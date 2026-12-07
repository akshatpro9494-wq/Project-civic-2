import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { assessProblemSafety } from './src/lib/safetyLayer.js';
import {
  FreeModelError,
  runClaudeAssistance,
  verifyFreeModelAvailability,
} from './server/freemodel.js';
import { sanitizeForAI } from './server/privacyFilter.js';
import { checkDistributedRateLimit, resolveClientIp } from './server/rateLimiter.js';

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';
const IS_VERCEL = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));

// Firebase Identity Toolkit validates the supplied ID token against this project's Web API key.
// This avoids loading the incompatible Firebase Admin transitive CommonJS/ESM dependency on Vercel.
function resolveFirebaseWebKey(): string {
  const configured = (process.env.FIREBASE_WEB_API_KEY || process.env.VITE_FIREBASE_API_KEY || '').trim();
  if (configured) return configured;
  for (const file of [path.resolve(process.cwd(), 'firebase-applet-config.json'), path.resolve(SERVER_DIR, 'firebase-applet-config.json')]) {
    try {
      const cfg = JSON.parse(fs.readFileSync(file, 'utf8')) as {apiKey?: string};
      if (cfg.apiKey) return cfg.apiKey;
    } catch { /* Try the other location. */ }
  }
  return '';
}
const firebaseWebKey = resolveFirebaseWebKey();
interface VerifiedCaller {
  uid: string | null;
  emailVerified: boolean;
}
async function resolveOptionalCaller(req: Request): Promise<VerifiedCaller> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ') || !firebaseWebKey) return {uid:null,emailVerified:false};
  const token = header.slice(7).trim();
  if (!token || token.length > 8192) return {uid:null,emailVerified:false};
  try {
    const response = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(firebaseWebKey), {
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),signal:AbortSignal.timeout(5000)
    });
    if (!response.ok) return {uid:null,emailVerified:false};
    const body = await response.json() as {users?: Array<{localId?:string;emailVerified?:boolean;disabled?:boolean}>};
    const user = body.users?.[0];
    if (!user?.localId || user.disabled) return {uid:null,emailVerified:false};
    return {uid:user.localId,emailVerified:Boolean(user.emailVerified)};
  } catch { return {uid:null,emailVerified:false}; }
}

const AssistRequestSchema = z
  .object({
    messages: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant']),
          content: z.string().trim().min(1).max(3000),
        }),
      )
      .min(1)
      .max(12),
    preferredLanguage: z.enum(['en', 'hi', 'hinglish']).default('en'),
    grievanceConsentGranted: z.boolean().default(false),
    userOverrideCategory: z
      .enum(['education', 'health_awareness', 'public_safety', 'civic_issues', 'other'])
      .optional(),
  })
  .refine(
    (data) => data.messages.reduce((sum, turn) => sum + turn.content.length, 0) <= 16_000,
    { message: 'Total conversation input exceeds maximum allowed length.' },
  );

export function createApiApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'civic-server' });
  });

  app.get('/api/ai/status', async (req: Request, res: Response) => {
    const force = req.query.verify === '1';
    const status = await verifyFreeModelAvailability(force);
    res.json(status);
  });

  app.post('/api/ai/assist', async (req: Request, res: Response) => {
    const caller = await resolveOptionalCaller(req);
    const clientIp = resolveClientIp(req);
    const rateKey = caller.uid ? `uid:${caller.uid}` : `ip:${clientIp}`;

    const rate = await checkDistributedRateLimit(rateKey, {
      windowMs: 10 * 60 * 1000,
      maxRequests: caller.uid ? 60 : 25,
      burstWindowMs: 60 * 1000,
      burstMax: caller.uid ? 15 : 8,
    });

    res.setHeader('RateLimit-Limit', String(rate.limit));
    res.setHeader('RateLimit-Remaining', String(rate.remaining));

    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      return res.status(429).json({
        errorCode: 'AI_RATE_LIMITED',
        message: 'Too many requests in a short window. Please wait a few minutes and try again.',
      });
    }

    const parsed = AssistRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        errorCode: 'BAD_REQUEST',
        message: 'Invalid request format or message length exceeded.',
      });
    }

    const latestUserTurn = [...parsed.data.messages].reverse().find((m) => m.role === 'user');
    const safety = assessProblemSafety(latestUserTurn?.content ?? '');

    const redactedSet = new Set<string>();
    const sanitizedMessages = parsed.data.messages.map((turn) => {
      const result = sanitizeForAI(turn.content, parsed.data.grievanceConsentGranted);
      result.redactedTypes.forEach((t) => redactedSet.add(t));
      return {
        role: turn.role,
        content: result.sanitizedText,
      };
    });

    try {
      const aiResponse = await runClaudeAssistance({
        messages: sanitizedMessages,
        preferredLanguage: parsed.data.preferredLanguage,
        grievanceConsentGranted: parsed.data.grievanceConsentGranted,
        userOverrideCategory: parsed.data.userOverrideCategory,
        safetyContext: {
          urgency: safety.urgency,
          isImmediateEmergency: safety.isImmediateEmergency,
          recommendedResourceIds: safety.recommendedResourceIds,
        },
      });

      return res.json({
        aiResponse,
        safety,
        privacyRedactedTypes: Array.from(redactedSet),
        authenticatedUid: caller.uid,
      });
    } catch (err) {
      if (err instanceof FreeModelError) {
        return res.status(err.statusCode).json({
          errorCode: err.errorCode,
          message: err.message,
          safety,
        });
      }
      return res.status(500).json({
        errorCode: 'AI_UNAVAILABLE',
        message: 'Unexpected server error while processing assistance request.',
        safety,
      });
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({
      errorCode: 'NOT_FOUND',
      message: 'API endpoint not found.',
    });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err && err.type === 'entity.too.large') {
      return res.status(413).json({
        errorCode: 'PAYLOAD_TOO_LARGE',
        message: 'Request payload exceeds the 64KB limit.',
      });
    }
    if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
      return res.status(400).json({
        errorCode: 'BAD_REQUEST',
        message: 'Malformed JSON request body.',
      });
    }
    if (req.path.startsWith('/api')) {
      return res.status(500).json({
        errorCode: 'INTERNAL_ERROR',
        message: 'Unexpected server error.',
      });
    }
    return next(err);
  });

  return app;
}

const app = createApiApp();

export async function startServer() {
  if (!IS_PROD && !IS_VERCEL) {
    const { attachDevViteMiddleware } = await import('./server/devVite.js');
    await attachDevViteMiddleware(app);
  } else if (!IS_VERCEL) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use(['/downloads', '/assets'], (_req: Request, res: Response) => {
      res.status(404).send('Asset not found.');
    });
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app.listen(PORT, HOST, () => {
    console.log(`[civic-server] listening on http://${HOST}:${PORT}`);
  });
}

function isDirectEntry(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return (
      fs.realpathSync(path.resolve(entry)) ===
      fs.realpathSync(fileURLToPath(import.meta.url))
    );
  } catch {
    return path.resolve(entry) === fileURLToPath(import.meta.url);
  }
}

if (!IS_VERCEL && isDirectEntry()) {
  void startServer();
}

export default app;

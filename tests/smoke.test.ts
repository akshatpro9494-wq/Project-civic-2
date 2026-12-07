import http from 'node:http';
import { describe, expect, it } from 'vitest';
import { assessProblemSafety } from '@/lib/safetyLayer';
import { buildPrintableReportHtml } from '@/lib/reportExport';
import { VERIFIED_RESOURCES_SEED } from '@/data/verifiedResourcesSeed';
import { buildGrievancePayload, resolveOfficialPortalForDraft } from '@/services';
import { CONTRACT_VERSION } from '@/schemas';
import { sanitizeForAI } from '../server/privacyFilter';
import { checkServerlessRateLimit } from '../server/rateLimiter';
import { createApiApp } from '../server';

describe('Stage 2 Functional Core Smoke Tests', () => {
  it('detects immediate emergencies and surfaces 112 without waiting for AI', () => {
    const res = assessProblemSafety('Someone has chest pain and is not breathing near Ward 2');
    expect(res.urgency).toBe('emergency');
    expect(res.isImmediateEmergency).toBe(true);
    expect(res.recommendedResourceIds).toContain('erss-112');
    expect(res.noticeEn).toMatch(/NOT an emergency-response service/i);
  });

  it('detects cyber financial fraud and recommends 1930', () => {
    const res = assessProblemSafety('UPI fraud happened, 15000 paise kat gaye');
    expect(res.urgency).toBe('time_sensitive');
    expect(res.recommendedResourceIds).toContain('cyber-1930');
  });

  it('strips secrets and government IDs always, while respecting grievance consent', () => {
    const raw =
      'My name is Ramesh, phone 9876543210, Aadhaar 1234 5678 9012, OTP: 998877, key sk-1234567890abcdef';
    const withoutConsent = sanitizeForAI(raw, false);
    expect(withoutConsent.sanitizedText).toContain('[REDACTED_PHONE]');
    expect(withoutConsent.sanitizedText).toContain('[REDACTED_GOV_ID]');
    expect(withoutConsent.sanitizedText).toContain('[REDACTED_CREDENTIAL]');
    expect(withoutConsent.sanitizedText).not.toContain('998877');

    const withConsent = sanitizeForAI(raw, true);
    expect(withConsent.sanitizedText).toContain('Ramesh');
    expect(withConsent.sanitizedText).toContain('[REDACTED_GOV_ID]');
    expect(withConsent.sanitizedText).not.toContain('998877');
  });

  it('resolves MP CM Helpline portal and builds GrievancePayload', () => {
    const portal = resolveOfficialPortalForDraft({ location: { state: 'Madhya Pradesh' } });
    expect(portal.officialUrl).toBe('https://cmhelpline.mp.gov.in/Public/OnlineComplaint.aspx');

    const payload = buildGrievancePayload({
      contractVersion: CONTRACT_VERSION,
      id: 'draft-mp-1',
      problemId: 'prob-1',
      category: 'civic_issues',
      subject: 'Water supply outage',
      narrative: 'No water supply for 5 days.',
      language: 'en',
      location: { state: 'Madhya Pradesh', district: 'Bhopal', locality: 'Arera Colony' },
      status: 'ready_for_handoff',
      citizenApprovedForHandoff: true,
      updatedAtIso: new Date().toISOString(),
    });
    expect(payload.schemaVersion).toBe(1);
    expect(payload.portalId).toBe('mp-cm-helpline');
    expect(payload.district).toBe('Bhopal');
  });

  it('escapes HTML and renders Hindi & English in downloadable solution report', () => {
    const html = buildPrintableReportHtml({
      title: 'स्ट्रीट लाइट <script>alert(1)</script>',
      problemSummary: 'मोहल्ले में लाइट खराब है',
      category: 'civic_issues',
      urgency: 'routine',
      actionSteps: [
        {
          stepNumber: 1,
          title: 'निरीक्षण',
          summary: 'खंभे की संख्या नोट करें',
          requiresExternalPortal: false,
        },
      ],
      resources: [VERIFIED_RESOURCES_SEED[2]],
      language: 'hi',
    });
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('स्ट्रीट लाइट');
    expect(html).toContain('Madhya Pradesh CM Helpline');
  });

  it('enforces bounded serverless burst & window rate limits with Retry-After metadata', () => {
    const key = `test-ip-${Date.now()}`;
    for (let i = 0; i < 3; i += 1) {
      const allowed = checkServerlessRateLimit(key, {
        windowMs: 60_000,
        maxRequests: 10,
        burstWindowMs: 10_000,
        burstMax: 3,
      });
      expect(allowed.allowed).toBe(true);
    }
    const blocked = checkServerlessRateLimit(key, {
      windowMs: 60_000,
      maxRequests: 10,
      burstWindowMs: 10_000,
      burstMax: 3,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });

  it('serves Express API endpoints cleanly in serverless app factory without Vite', async () => {
    const app = createApiApp();
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
      expect(healthRes.status).toBe(200);
      expect(healthRes.headers.get('cache-control')).toBe('no-store');
      const healthBody = (await healthRes.json()) as { ok: boolean };
      expect(healthBody.ok).toBe(true);

      const badAssist = await fetch(`http://127.0.0.1:${port}/api/ai/assist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [] }),
      });
      expect(badAssist.status).toBe(400);
      expect(badAssist.headers.get('ratelimit-limit')).toBe('25');

      const missingApi = await fetch(`http://127.0.0.1:${port}/api/nonexistent`);
      expect(missingApi.status).toBe(404);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});

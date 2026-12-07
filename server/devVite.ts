import type { Express } from 'express';

/**
 * Attaches Vite dev middleware exclusively during local development.
 * Kept in a separate module so production and Vercel Serverless Functions never import Vite.
 */
export async function attachDevViteMiddleware(app: Express): Promise<void> {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

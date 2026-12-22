import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { ApiError } from './lib/errors';
import { ensureSchema } from './lib/db';
import { authRouter } from './routes/auth';
import { adminRouter } from './routes/admin';
import { contactRouter } from './routes/contact';
import { publicRouter } from './routes/public';

const app = express();
const currentDir = path.dirname(fileURLToPath(import.meta.url));

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '100kb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use('/api', publicRouter);
app.use('/api/auth', authRouter);
app.use('/api/contact', contactRouter);
app.use('/api/admin', adminRouter);

app.use('/api', (req: Request, res: Response) => {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: `No API route matches ${req.method} ${req.originalUrl}.` },
  });
});

// Serve the built React client and let the SPA router handle deep links.
const clientDist = path.resolve(currentDir, '../../client/dist');
const indexHtml = path.join(clientDist, 'index.html');

if (fs.existsSync(indexHtml)) {
  app.use(express.static(clientDist, { index: false, maxAge: '1h' }));
  app.get('/{*splat}', (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(indexHtml);
  });
} else {
  app.get('/', (_req: Request, res: Response) => {
    res
      .status(503)
      .type('text/plain')
      .send('The client build was not found. Run "npm run build" before starting the server.');
  });
}

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ApiError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  const typed = err as { type?: string; status?: number; message?: string };
  if (typed?.type === 'entity.parse.failed') {
    res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON.' } });
    return;
  }
  if (typed?.type === 'entity.too.large') {
    res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } });
    return;
  }
  console.error('[unhandled-error]', err);
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.' },
  });
});

const port = Number.parseInt(process.env.PORT ?? '3000', 10);

if (!Number.isFinite(port) || port <= 0) {
  console.error('Invalid PORT value:', process.env.PORT);
  process.exit(1);
}

async function start(): Promise<void> {
  const schema = await ensureSchema();
  if (schema === 'applied') console.log('[startup] database schema created and seeded');
  else if (schema === 'failed') console.error('[startup] database schema bootstrap failed');

  app.listen(port, '0.0.0.0', () => {
    console.log(`Portfolio server listening on http://0.0.0.0:${port}`);
  });
}

void start();

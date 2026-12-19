import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createDeck,
  createOutline,
  getHealthStatus,
  mapEngineError,
  refineSlide,
} from './lib/presentationEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    return next(err);
  });

  app.get('/api/health', (_req, res) => {
    return res.json(getHealthStatus());
  });

  app.post('/api/presentations/outline', async (req, res) => {
    try {
      const result = await createOutline((req.body ?? {}) as Record<string, unknown>);
      return res.json(result);
    } catch (err) {
      const mapped = mapEngineError(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/presentations/generate', async (req, res) => {
    try {
      const result = await createDeck((req.body ?? {}) as Record<string, unknown>);
      return res.json(result);
    } catch (err) {
      const mapped = mapEngineError(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/presentations/refine-slide', async (req, res) => {
    try {
      const result = await refineSlide((req.body ?? {}) as Record<string, unknown>);
      return res.json(result);
    } catch (err) {
      const mapped = mapEngineError(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.all('/api/*', (req, res) => {
    return res.status(404).json({
      error: `API route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Slideform server listening on http://localhost:${PORT}`);
  });
}

startServer();

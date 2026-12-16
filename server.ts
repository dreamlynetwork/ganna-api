import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleGaanaApiRequest } from './src/api/gaanaCore.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', true);

  // Mount live Gaana API routes using the exact same Web Fetch handler used in Cloudflare Workers & Pages
  app.all('/api/*', async (req, res) => {
    try {
      const origin = `${req.protocol}://${req.get('host') || `localhost:${PORT}`}`;
      const fullUrl = new URL(req.originalUrl, origin);
      const webReq = new Request(fullUrl.toString(), {
        method: req.method,
        headers: new Headers(req.headers as Record<string, string>),
      });

      const webRes = await handleGaanaApiRequest(webReq);
      res.status(webRes.status);
      webRes.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });
      const body = await webRes.text();
      res.send(body);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Server error' });
    }
  });

  app.get('/api', async (req, res) => {
    const origin = `${req.protocol}://${req.get('host') || `localhost:${PORT}`}`;
    const webRes = await handleGaanaApiRequest(new Request(`${origin}/api`));
    const body = await webRes.text();
    res.status(webRes.status).type('application/json').send(body);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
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

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Gaana Edge API running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

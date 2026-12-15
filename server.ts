import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { getLivePowerData } from './lib/solarmanLive.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();

  app.get('/api/health', (_req, res) => {
    const configured = Boolean(
      process.env.SOLARMAN_APP_ID &&
        process.env.SOLARMAN_APP_SECRET &&
        process.env.SOLARMAN_EMAIL &&
        (process.env.SOLARMAN_PASSWORD || process.env.SOLARMAN_PASSWORD_SHA256)
    );
    res.json({ ok: true, configured });
  });

  app.get('/api/live', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    const payload = await getLivePowerData();
    res.json(payload);
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');
  const publicDir = path.resolve(__dirname, 'public');
  const rootIndex = path.resolve(publicDir, 'index.html');

  if (isProd && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    // Serve static PWA assets and strict ES5 index.html directly without ES6 HMR injection
    app.use(express.static(publicDir));
    app.get('/', (_req, res) => {
      res.sendFile(rootIndex);
    });
    app.get('*', (_req, res) => {
      res.sendFile(rootIndex);
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`SolarView TV server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SolarView TV server:', err);
  process.exit(1);
});

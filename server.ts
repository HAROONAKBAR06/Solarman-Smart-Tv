import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_API_BASES: Record<string, string> = {
  global: 'https://globalapi.solarmanpv.com',
  china: 'https://api.solarmanpv.com',
};

interface SolarSession {
  sessionId: string;
  appId: string;
  appSecret: string;
  email: string;
  region: 'global' | 'china';
  apiBase: string;
  accessToken: string;
  refreshToken?: string;
  uid?: string | number;
  expiresAt: number;
  createdAt: number;
}

const sessions = new Map<string, SolarSession>();

// Clean up expired sessions periodically
setInterval(() => {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    if (session.expiresAt + 24 * 60 * 60 * 1000 < now) {
      sessions.delete(id);
    }
  }
}, 60 * 60 * 1000).unref();

function sha256Lower(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex').toLowerCase();
}

function resolveApiBase(region?: string): { region: 'global' | 'china'; apiBase: string } {
  if (region === 'china') {
    return { region: 'china', apiBase: ALLOWED_API_BASES.china };
  }
  const envBase = process.env.SOLARMAN_API_BASE?.trim();
  if (envBase === ALLOWED_API_BASES.china) {
    return { region: 'china', apiBase: ALLOWED_API_BASES.china };
  }
  return { region: 'global', apiBase: ALLOWED_API_BASES.global };
}

function getBearerSession(req: express.Request): SolarSession | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return null;
  }
  const token = auth.slice(7).trim();
  if (!token) {
    return null;
  }
  return sessions.get(token) ?? null;
}

function formatSolarmanError(code: unknown, msg: unknown): string {
  const codeStr = String(code ?? '');
  const msgStr = String(msg ?? 'SolarmanPV API request failed');
  const knownHints: Record<string, string> = {
    '2101017': 'Invalid App ID. Verify your SolarmanPV Open API App ID.',
    '2101018': 'Invalid App Secret or password hash. Ensure your App Secret and account password are correct.',
    '2101019': 'Account email not found or does not match this region (Global vs China).',
    '2101012': 'Access token expired or invalid. Please sign in again.',
    '2102001': 'Station ID not found or your account lacks permission for this plant.',
    '429': 'SolarmanPV Open API rate limit reached. Try increasing the TV refresh interval.',
  };
  return knownHints[codeStr] ? `${knownHints[codeStr]} (${msgStr})` : msgStr;
}

async function callSolarmanApi<T>(
  session: SolarSession,
  endpointPath: string,
  payload: Record<string, unknown> = {},
  retryOnAuth = true
): Promise<T> {
  const url = `${session.apiBase}${endpointPath}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`SolarmanPV HTTP ${response.status}: ${response.statusText}`);
  }

  const data = (await response.json()) as Record<string, unknown>;
  if (data.success === false) {
    const code = String(data.code ?? '');
    if (retryOnAuth && (code === '2101012' || code === '401') && session.refreshToken) {
      const refreshed = await refreshSessionToken(session);
      if (refreshed) {
        return callSolarmanApi<T>(session, endpointPath, payload, false);
      }
    }
    throw new Error(formatSolarmanError(data.code, data.msg));
  }

  return data as T;
}

async function refreshSessionToken(session: SolarSession): Promise<boolean> {
  if (!session.refreshToken) return false;
  try {
    const tokenUrl = `${session.apiBase}/account/v1.0/token?appId=${encodeURIComponent(session.appId)}&language=en`;
    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appSecret: session.appSecret,
        refreshToken: session.refreshToken,
      }),
    });
    if (!response.ok) return false;
    const data = (await response.json()) as Record<string, unknown>;
    if (data.success === false || typeof data.access_token !== 'string') {
      return false;
    }
    session.accessToken = data.access_token;
    if (typeof data.refresh_token === 'string') {
      session.refreshToken = data.refresh_token;
    }
    const expiresInSec = typeof data.expires_in === 'number' ? data.expires_in : 3600 * 24;
    session.expiresAt = Date.now() + expiresInSec * 1000;
    return true;
  } catch {
    return false;
  }
}

async function authenticateWithSolarman(params: {
  appId: string;
  appSecret: string;
  email: string;
  password: string;
  isPreHashed?: boolean;
  region?: string;
}): Promise<SolarSession> {
  const { region, apiBase } = resolveApiBase(params.region);
  const passwordSha256 = params.isPreHashed
    ? params.password.trim().toLowerCase()
    : sha256Lower(params.password);

  if (!/^[a-f0-9]{64}$/.test(passwordSha256)) {
    throw new Error('Password hash must be a valid 64-character lowercase SHA-256 hex digest.');
  }

  const tokenUrl = `${apiBase}/account/v1.0/token?appId=${encodeURIComponent(params.appId.trim())}&language=en`;
  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      appSecret: params.appSecret.trim(),
      email: params.email.trim(),
      password: passwordSha256,
    }),
  });

  if (!response.ok) {
    throw new Error(`SolarmanPV authentication failed (HTTP ${response.status}).`);
  }

  const data = (await response.json()) as Record<string, unknown>;
  if (data.success === false || typeof data.access_token !== 'string') {
    throw new Error(formatSolarmanError(data.code, data.msg || 'Unable to obtain SolarmanPV access token.'));
  }

  const expiresInSec = typeof data.expires_in === 'number' ? data.expires_in : 60 * 60 * 24 * 7;
  const sessionId = crypto.randomBytes(32).toString('hex');
  const session: SolarSession = {
    sessionId,
    appId: params.appId.trim(),
    appSecret: params.appSecret.trim(),
    email: params.email.trim(),
    region,
    apiBase,
    accessToken: data.access_token,
    refreshToken: typeof data.refresh_token === 'string' ? data.refresh_token : undefined,
    uid: (data.uid as string | number | undefined) ?? undefined,
    expiresAt: Date.now() + expiresInSec * 1000,
    createdAt: Date.now(),
  };

  sessions.set(sessionId, session);
  return session;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const hasEnvAutoConnect = Boolean(
      process.env.SOLARMAN_APP_ID &&
        process.env.SOLARMAN_APP_SECRET &&
        process.env.SOLARMAN_EMAIL &&
        process.env.SOLARMAN_PASSWORD
    );
    res.json({ ok: true, hasEnvAutoConnect });
  });

  // Auto-connect using server-side .env credentials (for unattended living room TV displays)
  app.post('/api/auth/auto', async (_req, res) => {
    const appId = process.env.SOLARMAN_APP_ID?.trim();
    const appSecret = process.env.SOLARMAN_APP_SECRET?.trim();
    const email = process.env.SOLARMAN_EMAIL?.trim();
    const password = process.env.SOLARMAN_PASSWORD?.trim();

    if (!appId || !appSecret || !email || !password) {
      res.status(404).json({ error: 'Server-side SolarmanPV credentials are not configured.' });
      return;
    }

    try {
      const session = await authenticateWithSolarman({
        appId,
        appSecret,
        email,
        password,
        isPreHashed: /^[a-f0-9]{64}$/i.test(password),
      });
      res.json({
        sessionId: session.sessionId,
        email: session.email,
        uid: session.uid,
        region: session.region,
        expiresAt: session.expiresAt,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Auto-connect failed';
      res.status(401).json({ error: message });
    }
  });

  // Authenticate using user-provided SolarmanPV Open API credentials
  app.post('/api/auth/login', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const appId = typeof body.appId === 'string' ? body.appId.trim() : '';
    const appSecret = typeof body.appSecret === 'string' ? body.appSecret.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const isPreHashed = body.isPreHashed === true;
    const region = typeof body.region === 'string' ? body.region : 'global';

    if (!appId || !appSecret || !email || !password) {
      res.status(400).json({ error: 'App ID, App Secret, Email, and Password are all required.' });
      return;
    }

    try {
      const session = await authenticateWithSolarman({
        appId,
        appSecret,
        email,
        password,
        isPreHashed,
        region,
      });
      res.json({
        sessionId: session.sessionId,
        email: session.email,
        uid: session.uid,
        region: session.region,
        expiresAt: session.expiresAt,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication failed';
      res.status(401).json({ error: message });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    const session = getBearerSession(req);
    if (session) {
      sessions.delete(session.sessionId);
    }
    res.json({ ok: true });
  });

  // List stations / solar plants
  app.post('/api/solarman/stations', async (req, res) => {
    const session = getBearerSession(req);
    if (!session) {
      res.status(401).json({ error: 'Session expired or not authenticated.' });
      return;
    }
    try {
      const page = Number(req.body?.page ?? 1);
      const size = Math.min(50, Math.max(1, Number(req.body?.size ?? 20)));
      const data = await callSolarmanApi<Record<string, unknown>>(
        session,
        '/station/v1.0/list?language=en',
        { page, size }
      );
      res.json({
        total: data.total ?? 0,
        stationList: Array.isArray(data.stationList) ? data.stationList : [],
      });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to fetch stations' });
    }
  });

  // Real-time plant power flow & daily totals
  app.post('/api/solarman/realtime', async (req, res) => {
    const session = getBearerSession(req);
    if (!session) {
      res.status(401).json({ error: 'Session expired or not authenticated.' });
      return;
    }
    const stationId = Number(req.body?.stationId);
    if (!Number.isFinite(stationId) || stationId <= 0) {
      res.status(400).json({ error: 'Valid stationId is required.' });
      return;
    }
    try {
      const data = await callSolarmanApi<Record<string, unknown>>(
        session,
        '/station/v1.0/realTime?language=en',
        { stationId }
      );
      res.json(data);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to fetch real-time metrics' });
    }
  });

  // List devices (inverters, loggers, meters, batteries) in a station
  app.post('/api/solarman/devices', async (req, res) => {
    const session = getBearerSession(req);
    if (!session) {
      res.status(401).json({ error: 'Session expired or not authenticated.' });
      return;
    }
    const stationId = Number(req.body?.stationId);
    if (!Number.isFinite(stationId) || stationId <= 0) {
      res.status(400).json({ error: 'Valid stationId is required.' });
      return;
    }
    try {
      const data = await callSolarmanApi<Record<string, unknown>>(
        session,
        '/station/v1.0/device?language=en',
        { stationId, page: 1, size: 50 }
      );
      res.json({
        total: data.total ?? 0,
        deviceListItems: Array.isArray(data.deviceListItems) ? data.deviceListItems : [],
      });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to fetch station devices' });
    }
  });

  // Detailed current telemetry for a specific device SN
  app.post('/api/solarman/device-data', async (req, res) => {
    const session = getBearerSession(req);
    if (!session) {
      res.status(401).json({ error: 'Session expired or not authenticated.' });
      return;
    }
    const deviceSn = typeof req.body?.deviceSn === 'string' ? req.body.deviceSn.trim() : '';
    if (!deviceSn || !/^[a-zA-Z0-9_-]{3,64}$/.test(deviceSn)) {
      res.status(400).json({ error: 'Valid deviceSn is required.' });
      return;
    }
    try {
      const data = await callSolarmanApi<Record<string, unknown>>(
        session,
        '/device/v1.0/currentData?language=en',
        { deviceSn }
      );
      res.json(data);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to fetch device telemetry' });
    }
  });

  // Historical curve (timeType: 1=5min/day, 2=daily/month, 3=monthly/year, 4=yearly)
  app.post('/api/solarman/history', async (req, res) => {
    const session = getBearerSession(req);
    if (!session) {
      res.status(401).json({ error: 'Session expired or not authenticated.' });
      return;
    }
    const stationId = Number(req.body?.stationId);
    const timeType = Number(req.body?.timeType ?? 1);
    const startTime = typeof req.body?.startTime === 'string' ? req.body.startTime.trim() : '';
    const endTime = typeof req.body?.endTime === 'string' ? req.body.endTime.trim() : '';

    if (!Number.isFinite(stationId) || stationId <= 0) {
      res.status(400).json({ error: 'Valid stationId is required.' });
      return;
    }
    if (![1, 2, 3, 4].includes(timeType)) {
      res.status(400).json({ error: 'timeType must be 1, 2, 3, or 4.' });
      return;
    }
    if (!/^\d{4}(-\d{2}){0,2}$/.test(startTime) || !/^\d{4}(-\d{2}){0,2}$/.test(endTime)) {
      res.status(400).json({ error: 'Valid startTime and endTime strings are required.' });
      return;
    }

    try {
      const data = await callSolarmanApi<Record<string, unknown>>(
        session,
        '/station/v1.0/history?language=en',
        { stationId, timeType, startTime, endTime }
      );
      res.json({
        stationDataItems: Array.isArray(data.stationDataItems) ? data.stationDataItems : [],
      });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to fetch historical energy data' });
    }
  });

  // Station alerts
  app.post('/api/solarman/alerts', async (req, res) => {
    const session = getBearerSession(req);
    if (!session) {
      res.status(401).json({ error: 'Session expired or not authenticated.' });
      return;
    }
    const stationId = Number(req.body?.stationId);
    if (!Number.isFinite(stationId) || stationId <= 0) {
      res.status(400).json({ error: 'Valid stationId is required.' });
      return;
    }
    try {
      const data = await callSolarmanApi<Record<string, unknown>>(
        session,
        '/station/v1.0/alert?language=en',
        { stationId, page: 1, size: 20 }
      );
      res.json({
        alertList: Array.isArray(data.alertList) ? data.alertList : [],
      });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to fetch station alerts' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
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

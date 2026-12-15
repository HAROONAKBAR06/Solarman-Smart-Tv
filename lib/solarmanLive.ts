import crypto from 'node:crypto';

export interface LivePowerPayload {
  solarW: number;
  batteryW: number;
  batterySoc: number;
  loadW: number;
  gridW: number;
  serverTimeMs: number;
  configured: boolean;
  error?: string;
}

interface TokenCache {
  accessToken: string;
  expiresAt: number;
  stationId?: number;
}

const TOKEN_TTL_MS = 60 * 24 * 60 * 60 * 1000; // 60 days in-memory cache
let cache: TokenCache | null = null;
let inflightPromise: Promise<LivePowerPayload> | null = null;

function getApiBase(): string {
  const configured = process.env.SOLARMAN_API_BASE?.trim();
  if (configured === 'https://api.solarmanpv.com') {
    return 'https://api.solarmanpv.com';
  }
  return 'https://globalapi.solarmanpv.com';
}

function resolvePasswordSha256(): string {
  const preHashed = process.env.SOLARMAN_PASSWORD_SHA256?.trim().toLowerCase();
  if (preHashed && /^[a-f0-9]{64}$/.test(preHashed)) {
    return preHashed;
  }
  const raw = process.env.SOLARMAN_PASSWORD?.trim() ?? '';
  if (!raw) return '';
  if (/^[a-f0-9]{64}$/i.test(raw)) {
    return raw.toLowerCase();
  }
  return crypto.createHash('sha256').update(raw, 'utf8').digest('hex').toLowerCase();
}

async function fetchAccessToken(
  appId: string,
  appSecret: string,
  email: string,
  passwordSha256: string
): Promise<TokenCache> {
  const apiBase = getApiBase();
  const url = `${apiBase}/account/v1.0/token?appId=${encodeURIComponent(appId)}&language=en`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      appSecret,
      email,
      password: passwordSha256,
    }),
  });

  if (!res.ok) {
    throw new Error(`Solarman token HTTP ${res.status}`);
  }

  const data = (await res.json()) as Record<string, unknown>;
  if (data.success === false || typeof data.access_token !== 'string') {
    throw new Error(String(data.msg || `Solarman auth error ${data.code ?? ''}`));
  }

  const expiresInMs =
    typeof data.expires_in === 'number' && data.expires_in > 0
      ? Math.min(TOKEN_TTL_MS, data.expires_in * 1000)
      : TOKEN_TTL_MS;

  const envStationId = Number(process.env.SOLARMAN_STATION_ID);
  return {
    accessToken: data.access_token,
    expiresAt: Date.now() + expiresInMs,
    stationId: Number.isFinite(envStationId) && envStationId > 0 ? envStationId : cache?.stationId,
  };
}

async function callSolarman<T>(endpoint: string, accessToken: string, body: Record<string, unknown>): Promise<T> {
  const apiBase = getApiBase();
  const res = await fetch(`${apiBase}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(`Solarman API HTTP ${res.status}`);
  }

  const json = (await res.json()) as Record<string, unknown>;
  if (json.success === false) {
    const code = String(json.code ?? '');
    const err = new Error(String(json.msg || `Solarman API error ${code}`)) as Error & { code?: string };
    err.code = code;
    throw err;
  }

  return json as T;
}

async function fetchLiveOnce(): Promise<LivePowerPayload> {
  const appId = process.env.SOLARMAN_APP_ID?.trim() ?? '';
  const appSecret = process.env.SOLARMAN_APP_SECRET?.trim() ?? '';
  const email = process.env.SOLARMAN_EMAIL?.trim() ?? '';
  const passwordSha256 = resolvePasswordSha256();

  if (!appId || !appSecret || !email || !passwordSha256) {
    return {
      solarW: 0,
      batteryW: 0,
      batterySoc: 0,
      loadW: 0,
      gridW: 0,
      serverTimeMs: Date.now(),
      configured: false,
      error: 'Missing SOLARMAN_* environment variables',
    };
  }

  if (!cache || Date.now() >= cache.expiresAt - 60_000) {
    cache = await fetchAccessToken(appId, appSecret, email, passwordSha256);
  }

  if (!cache.stationId) {
    try {
      const listRes = await callSolarman<{ stationList?: Array<{ id: number }> }>(
        '/station/v1.0/list?language=en',
        cache.accessToken,
        { page: 1, size: 10 }
      );
      const first = listRes.stationList?.[0];
      if (!first?.id) {
        throw new Error('No solar stations found in SolarmanPV account');
      }
      cache.stationId = first.id;
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === '2101012' || code === '401') {
        cache = await fetchAccessToken(appId, appSecret, email, passwordSha256);
        const listRes = await callSolarman<{ stationList?: Array<{ id: number }> }>(
          '/station/v1.0/list?language=en',
          cache.accessToken,
          { page: 1, size: 10 }
        );
        const first = listRes.stationList?.[0];
        if (!first?.id) {
          throw new Error('No solar stations found in SolarmanPV account');
        }
        cache.stationId = first.id;
      } else {
        throw err;
      }
    }
  }

  let rt: Record<string, unknown>;
  try {
    rt = await callSolarman<Record<string, unknown>>('/station/v1.0/realTime?language=en', cache.accessToken, {
      stationId: cache.stationId,
    });
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === '2101012' || code === '401') {
      cache = await fetchAccessToken(appId, appSecret, email, passwordSha256);
      rt = await callSolarman<Record<string, unknown>>('/station/v1.0/realTime?language=en', cache.accessToken, {
        stationId: cache.stationId,
      });
    } else {
      throw err;
    }
  }

  const solarW = Math.round(Number(rt.generationPower ?? 0));
  const loadW = Math.round(Number(rt.usePower ?? 0));

  // Solarman / Deye inverters report dischargePower > 0 when discharging and
  // chargePower (often negative, e.g. -1980) when charging.
  // Convention for /api/live: batteryW > 0 = Charging, batteryW < 0 = Discharging.
  const chargeW = Number(rt.chargePower ?? 0);
  const dischargeW = Number(rt.dischargePower ?? 0);
  let batteryW = 0;
  if (Math.abs(dischargeW) > 0) {
    batteryW = -Math.round(Math.abs(dischargeW));
  } else if (Math.abs(chargeW) > 0) {
    batteryW = Math.round(Math.abs(chargeW));
  } else if (rt.batteryPower !== undefined && rt.batteryPower !== null) {
    // Solarman batteryPower is negative when charging, positive when discharging
    batteryW = -Math.round(Number(rt.batteryPower));
  }

  const batterySoc = Math.max(0, Math.min(100, Math.round(Number(rt.batterySoc ?? 0))));

  // Solarman reports purchasePower / wirePower (> 0) when importing from grid,
  // and gridPower (> 0) when exporting/feeding in to grid.
  // Convention for /api/live: gridW > 0 = Exporting, gridW < 0 = Importing.
  const rawGrid = rt.gridPower !== null && rt.gridPower !== undefined ? Number(rt.gridPower) : null;
  const rawPurchase = rt.purchasePower !== null && rt.purchasePower !== undefined ? Number(rt.purchasePower) : null;
  const rawWire = rt.wirePower !== null && rt.wirePower !== undefined ? Number(rt.wirePower) : null;

  let gridW = 0;
  if (rawPurchase !== null && rawPurchase > 0) {
    gridW = -Math.round(Math.abs(rawPurchase));
  } else if (rawGrid !== null && rawGrid !== 0) {
    gridW = Math.round(rawGrid);
  } else if (rawWire !== null && rawWire !== 0) {
    gridW = rawWire > 0 && rawGrid === null ? -Math.round(rawWire) : Math.round(rawWire);
  }

  return {
    solarW,
    batteryW,
    batterySoc,
    loadW,
    gridW,
    serverTimeMs: Date.now(),
    configured: true,
  };
}

export async function getLivePowerData(): Promise<LivePowerPayload> {
  if (!inflightPromise) {
    inflightPromise = fetchLiveOnce()
      .catch((err): LivePowerPayload => ({
        solarW: 0,
        batteryW: 0,
        batterySoc: 0,
        loadW: 0,
        gridW: 0,
        serverTimeMs: Date.now(),
        configured: true,
        error: err instanceof Error ? err.message : 'Solarman API error',
      }))
      .finally(() => {
        inflightPromise = null;
      });
  }
  return inflightPromise;
}

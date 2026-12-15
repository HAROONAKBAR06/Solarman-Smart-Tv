<div align="center">

<img src="./public/icon.svg" alt="SolarView TV Icon" width="96" height="96" />

# SolarView TV

**Single-Screen SolarmanPV Live Power Flow for Smart TVs & Android 4.4.4 (`CVTE_MSD338_512M`)**

Opens directly into a zero-login, zero-menu 4-node live energy flow screen (`Solar Array`, `Battery`, `Inverter`, `Home Load`, `Grid`) written in strict **ES5 + legacy CSS table/flexbox** for 512 MB Android 4.4.4 TV browsers, backed by a lightweight `/api/live` SolarmanPV token-caching proxy.

</div>

---

## GitHub Repository Description

> **Short Description (for GitHub "About" field):**
> Single-screen ES5 SolarmanPV live power flow display for Android 4.4.4 Smart TVs with a built-in `/api/live` token-caching proxy for Node.js and Vercel.
>
> **Suggested Topics:** `solarmanpv` `android-tv` `android-4-4` `smart-tv` `solar-monitoring` `es5` `pwa` `pwabuilder` `vercel` `nodejs`

---

## Architecture

```text
[ Android 4.4.4 TV Browser ]
        │  (GET /api/live every 15s via XMLHttpRequest)
        ▼
[ Lightweight Proxy (/api/live on Node.js or Vercel) ]
        │  1. Uses built-in ENV credentials (zero login screen)
        │  2. Caches Solarman Bearer token in memory (50 days)
        │  3. Calls globalapi.solarmanpv.com over TLS 1.2+
        ▼
[ Solarman Open API ]
```

---

## Environment Variables

Configure these in `.env` (local PC), **AI Studio Secrets**, or **Vercel Environment Variables**:

```env
SOLARMAN_APP_ID=your_app_id
SOLARMAN_APP_SECRET=your_app_secret
SOLARMAN_EMAIL=your_solarman_email
SOLARMAN_PASSWORD=your_plain_or_sha256_password
# Optional: supply pre-hashed lowercase SHA-256 directly
# SOLARMAN_PASSWORD_SHA256=
# Optional: pin a specific stationId (auto-discovers first station if omitted)
# SOLARMAN_STATION_ID=
SOLARMAN_API_BASE=https://globalapi.solarmanpv.com
```

---

## Running Locally (Plain HTTP for Built-In Android 4.4.4 TV Browser)

Because Android 4.4.4's stock browser cannot complete modern TLS 1.2/1.3 handshakes with cloud CDNs, running the server on your local home PC lets your TV connect directly over plain HTTP (`http://<YOUR_PC_IP>:3000`), or install **Firefox 68.11.0 (`armeabi-v7a`)** on the TV to load your HTTPS Vercel URL.

```bash
npm install
npm run dev
```

For production or Vercel deployment:

```bash
npm run lint
npm run build
NODE_ENV=production npm start
```

---

## Key Files

- `index.html` — Single-file strict ES5 (`var`, `function`, `XMLHttpRequest`, legacy table/flexbox) 4-node live power flow display (`15s` polling + `1px` keep-awake toggle).
- `lib/solarmanLive.ts` — Shared SolarmanPV token manager (50-day in-memory cache), station auto-discovery, and `/station/v1.0/realTime` mapper.
- `server.ts` — Express server serving `/api/live`, `index.html`, and PWA assets on port `3000`.
- `api/live.ts` & `vercel.json` — Serverless `/api/live` route and static build config for Vercel.
- `public/manifest.json` & `public/sw.js` — Standalone landscape PWA manifest (`192x192` and `512x512` PNG icons) and service worker for PWABuilder packaging.

<div align="center">

<img src="./public/icon.svg" alt="SolarView TV Icon" width="96" height="96" />

# SolarView TV

**Living Room Smart TV & Android TV Display for SolarmanPV**

Live solar generation, battery state, and inverter telemetry designed for 10-foot couch viewing—complete with standard TV remote D-pad navigation, an in-app virtual mouse cursor, PWA installability, and an Android TV APK wrapper generator.

![React](https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5%2B-20232A?style=flat-square&logo=typescript&logoColor=3178C6)
![Express](https://img.shields.io/badge/Express-4-20232A?style=flat-square&logo=express&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-20232A?style=flat-square&logo=tailwindcss&logoColor=38BDF8)
![PWA Ready](https://img.shields.io/badge/PWA-PWABuilder_Ready-F59E0B?style=flat-square)

</div>

---

## GitHub Repository Description

> **Short Description (for GitHub "About" field):**
> Living room Smart TV & Android TV dashboard for SolarmanPV Open API with TV remote D-pad navigation, an in-app virtual mouse cursor, PWABuilder support, and an Android TV APK wrapper generator.
>
> **Suggested Topics:** `solarmanpv` `android-tv` `smart-tv` `solar-monitoring` `pwa` `pwabuilder` `virtual-mouse` `react` `typescript` `express`

---

## Features

- **10-Foot Living Room Dashboard** — High-contrast dark slate interface (`Outfit`, `Plus Jakarta Sans`, and `JetBrains Mono` tabular figures) built for TVs viewed from across the room, including configurable **TV Overscan Safe Margins** (`0%`, `2%`, `4%`).
- **Live Energy Flow Schematic** — Animated power flow across your **Solar Array (PV)**, **Inverter**, **Battery Bank (SOC %)**, **Home Load**, and **Utility Grid** (importing vs. exporting).
- **Interactive Yield & Power Charts** — Switch between **Today (5-min)**, **Month (Daily)**, **Year (Monthly)**, and **Lifetime (Yearly)** curves and inspect data points with the virtual mouse.
- **Station Equipment & Alerts** — Inspect online/offline status and live register telemetry (PV string voltages/currents, AC grid frequency, heatsink temperature, battery bus voltage) for inverters, loggers, and batteries.
- **Standard TV Remote D-Pad Navigation** — Geometric nearest-neighbor spatial focus across every card, button, and tab, plus an **On-Screen TV Keyboard** for typing API credentials without a physical keyboard.
- **In-App Virtual Mouse Cursor (`M` / `F1`)** — Toggle an accelerated 60fps pointer controlled by TV remote arrow keys with edge auto-scrolling and click ripples.
- **Secure SolarmanPV Open API Proxy** — Express backend (`/api/*`) hashes your password into lowercase SHA-256 on the server, authenticates against `globalapi.solarmanpv.com` (or `api.solarmanpv.com` for China), and keeps your App Secret and access tokens in server memory.
- **PWA & Android TV APK Ready** — Includes `public/manifest.json` (`standalone`, `landscape`, `192x192` & `512x512` PNG + maskable icons), a service worker (`public/sw.js`), and a built-in **Android TV APK** tab generating `MainActivity.kt` and `AndroidManifest.xml` for Android Studio.

---

## TV Remote Controls

| Remote Key / Shortcut | D-Pad Focus Mode | Virtual Mouse Mode |
| :--- | :--- | :--- |
| **Arrow Up / Down / Left / Right** | Move focus ring spatially | Glide mouse pointer (accelerates when held) |
| **OK / Enter** | Activate focused control or open TV keyboard | Click element under cursor |
| **M** or **F1** | Switch to Virtual Mouse Mode | Switch back to D-Pad Focus Mode |
| **Back / Escape** | Close modal or return to Overview | Close modal or return to Overview |
| **Play/Pause** or **R** | Refresh live solar telemetry | Refresh live solar telemetry |
| **Channel Up / Down** (`PgUp`/`PgDn`) | Scroll viewport | Scroll viewport |

---

## SolarmanPV Open API Setup

SolarView TV uses the official **SolarmanPV Open API v1.0** token authentication flow:

```text
POST https://globalapi.solarmanpv.com/account/v1.0/token?appId=<APP_ID>&language=en
Body: { "appSecret": "<APP_SECRET>", "email": "<EMAIL>", "password": "<SHA256_LOWERCASE>" }
```

You can sign in directly from your TV using the Sign-In screen (with the on-screen TV remote keyboard), or configure `.env` for unattended living room auto-connect:

```bash
cp .env.example .env
```

```env
# Optional server-side SolarmanPV auto-connect credentials
SOLARMAN_APP_ID=your_app_id
SOLARMAN_APP_SECRET=your_app_secret
SOLARMAN_EMAIL=your_solarman_email
SOLARMAN_PASSWORD=your_plain_or_sha256_password
SOLARMAN_API_BASE=https://globalapi.solarmanpv.com
```

> **Note:** You can also click **Preview Living Room TV Demo** on the sign-in screen to explore the live dashboard, devices view, and virtual mouse before connecting your SolarmanPV account.

---

## Local Development & Production

```bash
# Install dependencies
npm install

# Run full-stack Express + Vite dev server on port 3000
npm run dev

# Type-check and build production bundle
npm run lint
npm run build

# Start production server
NODE_ENV=production npm start
```

---

## Packaging for Android TV (PWABuilder or Native APK)

### Option 1: PWABuilder
1. Deploy or host SolarView TV over HTTPS.
2. Enter your hosted URL at [pwabuilder.com](https://www.pwabuilder.com).
3. `public/manifest.json` (`display: "standalone"`, `orientation: "landscape"`, `192x192` & `512x512` icons) and `public/sw.js` are pre-configured for Android TWA / APK packaging.

### Option 2: Built-In Android TV Leanback Wrapper
1. Open the **Android TV APK** tab inside SolarView TV.
2. Choose either **SolarView TV App** (your server URL) or **SolarmanPV Portal** (`https://home.solarmanpv.com/login`).
3. Download the generated `MainActivity.kt` and `AndroidManifest.xml` into an Android Studio Kotlin project, build the APK, and sideload to your TV:
   ```bash
   adb connect <TV_IP_ADDRESS>
   adb install app-debug.apk
   ```

---

## Project Structure

```text
├── public/
│   ├── manifest.json            # Standalone landscape PWA manifest
│   ├── sw.js                    # Service worker for shell & icon caching
│   ├── icon.svg                 # Vector app icon
│   ├── icon-192x192.png         # Standard 192x192 PWA icon
│   ├── icon-512x512.png         # Standard 512x512 PWA icon
│   ├── icon-maskable-512x512.png# Safe-zone padded maskable icon
│   └── apple-touch-icon.png     # 180x180 iOS home screen icon
├── src/
│   ├── components/
│   │   ├── ApkExportView.tsx    # Native Android TV Kotlin/Manifest generator
│   │   ├── DashboardView.tsx    # 10-foot living room KPI & station overview
│   │   ├── DevicesView.tsx      # Inverter/battery/logger telemetry & alerts
│   │   ├── LoginView.tsx        # SolarmanPV Open API login & demo entry
│   │   ├── PowerFlowDiagram.tsx # Animated solar/battery/home/grid SVG flow
│   │   ├── PWAInstallButton.tsx # In-app install prompt & offline indicator
│   │   ├── RemoteControlView.tsx# TV calibration, refresh & remote settings
│   │   ├── SolarCharts.tsx      # Interactive SVG power & energy yield charts
│   │   ├── TvOnScreenKeyboard.tsx# D-pad navigable on-screen keyboard
│   │   └── VirtualMouseOverlay.tsx# 60fps virtual mouse pointer & remote pad
│   ├── data/demoSolarData.ts    # Realistic SolarmanPV demo station dataset
│   ├── hooks/
│   │   ├── usePWAInstall.ts     # beforeinstallprompt & online status hooks
│   │   └── useTvRemoteAndMouse.ts# Spatial D-pad & virtual mouse engine
│   ├── types/solarman.ts        # Shared SolarmanPV TypeScript definitions
│   ├── App.tsx                  # Root TV shell & SolarmanPV telemetry loop
│   ├── index.css                # Tailwind v4 theme & TV focus styles
│   └── main.tsx                 # React entry point
├── server.ts                    # Express SolarmanPV Open API proxy & server
├── index.html                   # HTML shell with manifest & SW registration
└── package.json
```

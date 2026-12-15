import { useState } from 'react';
import { Check, Copy, Download, MousePointer2, Sliders, Tv } from 'lucide-react';
import type { TvInputMode } from '../hooks/useTvRemoteAndMouse';

interface RemoteControlViewProps {
  inputMode: TvInputMode;
  onToggleInputMode: (next?: TvInputMode) => void;
  refreshSeconds: number;
  onChangeRefreshSeconds: (sec: number) => void;
  overscanPadding: number;
  onChangeOverscanPadding: (px: number) => void;
  showRemotePad: boolean;
  onToggleRemotePad: () => void;
}

const REFRESH_OPTIONS = [
  { label: '15s', value: 15 },
  { label: '30s', value: 30 },
  { label: '60s', value: 60 },
  { label: '5m', value: 300 },
  { label: 'Paused', value: 0 },
];

const OVERSCAN_OPTIONS = [
  { label: '0% (Full Edge)', value: 0 },
  { label: '2% Safe Area', value: 20 },
  { label: '4% Overscan TV', value: 40 },
];

export function RemoteControlView({
  inputMode,
  onToggleInputMode,
  refreshSeconds,
  onChangeRefreshSeconds,
  overscanPadding,
  onChangeOverscanPadding,
  showRemotePad,
  onToggleRemotePad,
}: RemoteControlViewProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);

  const currentUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard blocked in restricted browser frame
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">TV Remote, Virtual Mouse & Living Room Display</h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure couch-distance overscan margins, auto-refresh intervals, and test the inside virtual mouse cursor.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Interactive Mouse & Remote Controls */}
        <section className="lg:col-span-6 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                <MousePointer2 className="w-5 h-5 text-amber-400" />
                <span>Navigation & Pointer Mode</span>
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Switch between snappy D-Pad focus jumping and the free-roaming Virtual Mouse cursor.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => onToggleInputMode('dpad')}
              className={`p-4 rounded-xl border text-left transition-colors ${
                inputMode === 'dpad'
                  ? 'bg-amber-500/15 border-amber-500 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <p className="text-base font-semibold">D-Pad Focus Mode</p>
              <p className="text-xs text-slate-400 mt-1">
                Arrow keys jump cleanly between buttons, stations, and timeframes.
              </p>
            </button>

            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => onToggleInputMode('mouse')}
              className={`p-4 rounded-xl border text-left transition-colors ${
                inputMode === 'mouse'
                  ? 'bg-amber-500/15 border-amber-500 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <p className="text-base font-semibold">Virtual Mouse Mode</p>
              <p className="text-xs text-slate-400 mt-1">
                Arrow keys glide an on-screen pointer to hover charts and click anywhere.
              </p>
            </button>
          </div>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-white">On-Screen Remote Simulator</p>
              <p className="text-xs text-slate-400">Show a clickable TV remote pad on the bottom right</p>
            </div>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={onToggleRemotePad}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border whitespace-nowrap ${
                showRemotePad
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
            >
              {showRemotePad ? 'Hide Remote Pad' : 'Show Remote Pad'}
            </button>
          </div>

          {/* Remote Key Reference Table */}
          <div className="pt-2 border-t border-slate-800">
            <h3 className="text-sm font-semibold text-slate-200 mb-3">Standard TV Remote Mapping</h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
                <span className="text-slate-400">Arrow D-Pad</span>
                <span className="font-mono-tabular text-slate-100">Move Focus / Cursor</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
                <span className="text-slate-400">Center / OK</span>
                <span className="font-mono-tabular text-slate-100">Select / Click</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
                <span className="text-slate-400">M / F1 Key</span>
                <span className="font-mono-tabular text-amber-300">Toggle Mouse Mode</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
                <span className="text-slate-400">Back / Esc</span>
                <span className="font-mono-tabular text-slate-100">Close / Return</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
                <span className="text-slate-400">Play / Pause / R</span>
                <span className="font-mono-tabular text-slate-100">Refresh Now</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
                <span className="text-slate-400">Ch+ / Ch-</span>
                <span className="font-mono-tabular text-slate-100">Scroll Page</span>
              </div>
            </div>
          </div>
        </section>

        {/* Right: TV Display Calibration & Portal Quick Open */}
        <section className="lg:col-span-6 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-6">
          <div>
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-amber-400" />
              <span>Living Room TV Calibration</span>
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Tune polling intervals to stay well within SolarmanPV Open API quotas and prevent TV bezel cropping.
            </p>
          </div>

          <div>
            <p className="text-sm font-medium text-slate-200 mb-2">Auto-Refresh Interval</p>
            <div className="flex flex-wrap gap-2">
              {REFRESH_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => onChangeRefreshSeconds(opt.value)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium border whitespace-nowrap ${
                    refreshSeconds === opt.value
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-slate-200 mb-2">TV Overscan Safe Margin</p>
            <div className="flex flex-wrap gap-2">
              {OVERSCAN_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => onChangeOverscanPadding(opt.value)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium border whitespace-nowrap ${
                    overscanPadding === opt.value
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Tv className="w-4 h-4 text-emerald-400" />
              <span>Open Directly on Your Smart TV Browser</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Bookmark this URL in <strong className="text-slate-200">TV Bro</strong>,{' '}
              <strong className="text-slate-200">BrowseHere</strong>, or <strong className="text-slate-200">Fully Kiosk</strong>{' '}
              on Android TV, or package it into the native Android TV APK on the next tab.
            </p>
            <div className="flex items-center gap-2">
              <div className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 font-mono-tabular text-xs text-slate-300 truncate">
                {currentUrl}
              </div>
              <button
                type="button"
                data-tv-focusable="true"
                onClick={copyUrl}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-white flex items-center gap-1.5 shrink-0"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Copied' : 'Copy URL'}</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" />
              <span>Need the original home.solarmanpv.com web login with a TV mouse? Use the Android TV APK tab.</span>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

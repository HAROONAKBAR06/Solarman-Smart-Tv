import { useCallback, useEffect, useRef, useState } from 'react';
import { LogOut, MousePointer2, RefreshCw, Tv } from 'lucide-react';
import { ApkExportView } from './components/ApkExportView';
import { DashboardView } from './components/DashboardView';
import { DevicesView } from './components/DevicesView';
import { LoginView } from './components/LoginView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { RemoteControlView } from './components/RemoteControlView';
import { TvOnScreenKeyboard } from './components/TvOnScreenKeyboard';
import { VirtualMouseOverlay } from './components/VirtualMouseOverlay';
import {
  DEMO_ALERTS,
  DEMO_DEVICES,
  DEMO_DEVICE_TELEMETRY,
  DEMO_STATIONS,
  getDemoHistory,
  getDemoRealtime,
} from './data/demoSolarData';
import { useTvRemoteAndMouse } from './hooks/useTvRemoteAndMouse';
import type {
  DeviceTelemetryEntry,
  SolarAlert,
  SolarDevice,
  SolarHistoryPoint,
  SolarRealTimeData,
  SolarSessionInfo,
  SolarStation,
} from './types/solarman';

type AppTab = 'overview' | 'devices' | 'remote' | 'apk';

interface TvKeyboardState {
  label: string;
  value: string;
  isPassword?: boolean;
  onChange: (next: string) => void;
}

function getDateStrings(timeType: 1 | 2 | 3 | 4): { startTime: string; endTime: string } {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');

  if (timeType === 1) {
    const today = `${yyyy}-${mm}-${dd}`;
    return { startTime: today, endTime: today };
  }
  if (timeType === 2) {
    return { startTime: `${yyyy}-${mm}-01`, endTime: `${yyyy}-${mm}-${dd}` };
  }
  if (timeType === 3) {
    return { startTime: `${yyyy}-01`, endTime: `${yyyy}-12` };
  }
  return { startTime: `${yyyy - 5}`, endTime: `${yyyy}` };
}

function formatHistoryLabel(raw: Record<string, unknown>, timeType: 1 | 2 | 3 | 4): string {
  if (timeType === 1 && typeof raw.dateTime === 'number') {
    return new Date(raw.dateTime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  if (timeType === 2 && raw.year && raw.month && raw.day) {
    return `${String(raw.month).padStart(2, '0')}/${String(raw.day).padStart(2, '0')}`;
  }
  if (timeType === 3 && raw.year && raw.month) {
    return `${raw.year}-${String(raw.month).padStart(2, '0')}`;
  }
  if (raw.year) {
    return String(raw.year);
  }
  return String(raw.dateTime ?? '');
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [session, setSession] = useState<SolarSessionInfo | null>(null);
  const [hasEnvAutoConnect, setHasEnvAutoConnect] = useState(false);

  const [stations, setStations] = useState<SolarStation[]>([]);
  const [selectedStationId, setSelectedStationId] = useState<number | null>(null);
  const [realtime, setRealtime] = useState<SolarRealTimeData | null>(null);
  const [history, setHistory] = useState<SolarHistoryPoint[]>([]);
  const [timeType, setTimeType] = useState<1 | 2 | 3 | 4>(1);
  const [devices, setDevices] = useState<SolarDevice[]>([]);
  const [selectedDeviceSn, setSelectedDeviceSn] = useState<string | null>(null);
  const [deviceTelemetry, setDeviceTelemetry] = useState<DeviceTelemetryEntry[]>([]);
  const [alerts, setAlerts] = useState<SolarAlert[]>([]);

  const [loadingData, setLoadingData] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingTelemetry, setLoadingTelemetry] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [refreshSeconds, setRefreshSeconds] = useState<number>(30);
  const [overscanPadding, setOverscanPadding] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('solarview_overscan') ?? 0);
    } catch {
      return 0;
    }
  });
  const [showRemotePad, setShowRemotePad] = useState(false);
  const [tvKeyboard, setTvKeyboard] = useState<TvKeyboardState | null>(null);

  const activeInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  const handleOpenInputKeyboard = useCallback((input: HTMLInputElement | HTMLTextAreaElement) => {
    activeInputRef.current = input;
    const labelEl = input.id ? document.querySelector(`label[for="${input.id}"]`) : null;
    const label = labelEl?.textContent?.trim() || input.placeholder || 'Text Input';

    setTvKeyboard({
      label,
      value: input.value,
      isPassword: input.type === 'password',
      onChange: (nextVal: string) => {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
        if (setter && input instanceof HTMLInputElement) {
          setter.call(input, nextVal);
          input.dispatchEvent(new Event('input', { bubbles: true }));
        } else {
          input.value = nextVal;
        }
        setTvKeyboard((prev) => (prev ? { ...prev, value: nextVal } : null));
      },
    });
  }, []);

  const refreshAllRef = useRef<() => void>(() => {});

  const { inputMode, toggleInputMode, cursor, clickPulseId, hoveredLabel, triggerRemoteKey } =
    useTvRemoteAndMouse({
      onBack: () => {
        if (tvKeyboard) {
          setTvKeyboard(null);
          return;
        }
        if (showRemotePad) {
          setShowRemotePad(false);
          return;
        }
        if (activeTab !== 'overview') {
          setActiveTab('overview');
        }
      },
      onToggleRefresh: () => refreshAllRef.current(),
      onOpenInputKeyboard: handleOpenInputKeyboard,
    });

  // Persist display overscan preference locally
  useEffect(() => {
    try {
      localStorage.setItem('solarview_overscan', String(overscanPadding));
    } catch {
      // ignore storage errors
    }
  }, [overscanPadding]);

  // Check server health & optional auto-connect on boot
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/health');
        const health = await res.json();
        if (cancelled) return;
        const hasEnv = Boolean(health.hasEnvAutoConnect);
        setHasEnvAutoConnect(hasEnv);
        if (hasEnv) {
          const autoRes = await fetch('/api/auth/auto', { method: 'POST' });
          if (autoRes.ok && !cancelled) {
            const sess = (await autoRes.json()) as SolarSessionInfo;
            setSession(sess);
          }
        }
      } catch {
        // Server still booting or offline
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const apiPost = useCallback(
    async <T,>(endpoint: string, body: Record<string, unknown> = {}): Promise<T> => {
      if (!session) throw new Error('Not authenticated');
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.sessionId}`,
        },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setSession(null);
        }
        throw new Error(json.error || `Request failed (${res.status})`);
      }
      return json as T;
    },
    [session]
  );

  const loadStations = useCallback(async () => {
    if (!session) return;
    setDataError(null);
    if (session.isDemo) {
      setStations(DEMO_STATIONS);
      setSelectedStationId((prev) => prev ?? DEMO_STATIONS[0].id);
      return;
    }

    setLoadingData(true);
    try {
      const data = await apiPost<{ stationList: SolarStation[] }>('/api/solarman/stations', { page: 1, size: 20 });
      setStations(data.stationList);
      if (data.stationList.length > 0) {
        setSelectedStationId((prev) =>
          prev && data.stationList.some((s) => s.id === prev) ? prev : data.stationList[0].id
        );
      }
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load solar stations');
    } finally {
      setLoadingData(false);
    }
  }, [apiPost, session]);

  const loadStationTelemetry = useCallback(
    async (stationId: number, activeTimeType: 1 | 2 | 3 | 4) => {
      if (!session) return;
      if (session.isDemo) {
        setRealtime(getDemoRealtime(stationId));
        setHistory(getDemoHistory(activeTimeType));
        setDevices(DEMO_DEVICES);
        setSelectedDeviceSn((prev) => prev ?? DEMO_DEVICES[0].deviceSn);
        setAlerts(DEMO_ALERTS);
        return;
      }

      setLoadingData(true);
      setLoadingHistory(true);
      setDataError(null);
      try {
        const { startTime, endTime } = getDateStrings(activeTimeType);
        const [rtRes, histRes, devRes, alertRes] = await Promise.all([
          apiPost<Record<string, unknown>>('/api/solarman/realtime', { stationId }),
          apiPost<{ stationDataItems: Record<string, unknown>[] }>('/api/solarman/history', {
            stationId,
            timeType: activeTimeType,
            startTime,
            endTime,
          }),
          apiPost<{ deviceListItems: SolarDevice[] }>('/api/solarman/devices', { stationId }),
          apiPost<{ alertList: SolarAlert[] }>('/api/solarman/alerts', { stationId }).catch(() => ({
            alertList: [],
          })),
        ]);

        setRealtime({
          stationId,
          generationPower: Number(rtRes.generationPower ?? 0),
          usePower: Number(rtRes.usePower ?? 0),
          gridPower: Number(rtRes.gridPower ?? rtRes.wirePower ?? 0),
          chargePower: Number(rtRes.chargePower ?? 0),
          dischargePower: Number(rtRes.dischargePower ?? 0),
          batterySoc: Number(rtRes.batterySoc ?? 0),
          generationToday: Number(rtRes.generationToday ?? 0),
          generationTotal: Number(rtRes.generationTotal ?? 0),
          useToday: Number(rtRes.useToday ?? 0),
          gridToday: Number(rtRes.gridToday ?? 0),
          buyToday: Number(rtRes.buyToday ?? 0),
          lastUpdateTime: typeof rtRes.lastUpdateTime === 'number' ? rtRes.lastUpdateTime : undefined,
          networkStatus: typeof rtRes.networkStatus === 'string' ? rtRes.networkStatus : undefined,
        });

        setHistory(
          histRes.stationDataItems.map((item) => ({
            label: formatHistoryLabel(item, activeTimeType),
            generationPower: typeof item.generationPower === 'number' ? item.generationPower : undefined,
            usePower: typeof item.usePower === 'number' ? item.usePower : undefined,
            gridPower: typeof item.gridPower === 'number' ? item.gridPower : undefined,
            batterySoc: typeof item.batterySoc === 'number' ? item.batterySoc : undefined,
            generationValue: typeof item.generationValue === 'number' ? item.generationValue : undefined,
            useValue: typeof item.useValue === 'number' ? item.useValue : undefined,
            gridValue: typeof item.gridValue === 'number' ? item.gridValue : undefined,
            buyValue: typeof item.buyValue === 'number' ? item.buyValue : undefined,
          }))
        );

        setDevices(devRes.deviceListItems);
        if (devRes.deviceListItems.length > 0) {
          setSelectedDeviceSn((prev) =>
            prev && devRes.deviceListItems.some((d) => d.deviceSn === prev)
              ? prev
              : devRes.deviceListItems[0].deviceSn
          );
        }
        setAlerts(alertRes.alertList);
      } catch (err) {
        setDataError(err instanceof Error ? err.message : 'Unable to refresh station telemetry');
      } finally {
        setLoadingData(false);
        setLoadingHistory(false);
      }
    },
    [apiPost, session]
  );

  const loadDeviceDetails = useCallback(
    async (deviceSn: string) => {
      if (!session) return;
      if (session.isDemo) {
        setDeviceTelemetry(DEMO_DEVICE_TELEMETRY[deviceSn] ?? []);
        return;
      }
      setLoadingTelemetry(true);
      try {
        const res = await apiPost<{ dataList?: DeviceTelemetryEntry[] }>('/api/solarman/device-data', {
          deviceSn,
        });
        setDeviceTelemetry(Array.isArray(res.dataList) ? res.dataList : []);
      } catch {
        setDeviceTelemetry([]);
      } finally {
        setLoadingTelemetry(false);
      }
    },
    [apiPost, session]
  );

  // Load stations when session starts
  useEffect(() => {
    if (session) {
      loadStations();
    }
  }, [loadStations, session]);

  // Load selected station telemetry & history
  useEffect(() => {
    if (session && selectedStationId !== null) {
      loadStationTelemetry(selectedStationId, timeType);
    }
  }, [loadStationTelemetry, selectedStationId, session, timeType]);

  // Load selected device live registers
  useEffect(() => {
    if (session && selectedDeviceSn && activeTab === 'devices') {
      loadDeviceDetails(selectedDeviceSn);
    }
  }, [activeTab, loadDeviceDetails, selectedDeviceSn, session]);

  // Auto-refresh interval for living room TV display
  useEffect(() => {
    if (!session || selectedStationId === null || refreshSeconds <= 0) return;
    const timer = setInterval(() => {
      loadStationTelemetry(selectedStationId, timeType);
    }, refreshSeconds * 1000);
    return () => clearInterval(timer);
  }, [loadStationTelemetry, refreshSeconds, selectedStationId, session, timeType]);

  refreshAllRef.current = () => {
    if (session && selectedStationId !== null) {
      loadStationTelemetry(selectedStationId, timeType);
    }
  };

  const handleStartDemo = () => {
    setSession({
      sessionId: 'demo-session',
      email: 'livingroom@solarview.local',
      region: 'global',
      expiresAt: Date.now() + 86400_000,
      isDemo: true,
    });
    setActiveTab('overview');
  };

  const handleLogout = async () => {
    if (session && !session.isDemo) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.sessionId}` },
      }).catch(() => {});
    }
    setSession(null);
    setStations([]);
    setSelectedStationId(null);
    setRealtime(null);
    setHistory([]);
    setDevices([]);
    setActiveTab('overview');
  };

  const selectedStation = stations.find((s) => s.id === selectedStationId) ?? stations[0] ?? null;

  const navItems: { id: AppTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'devices', label: 'Devices' },
    { id: 'remote', label: 'Remote & Mouse' },
    { id: 'apk', label: 'Android TV APK' },
  ];

  return (
    <div
      className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col"
      style={{ padding: `${overscanPadding}px` }}
    >
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="border-b border-slate-800/90 bg-[#0B111E]/95 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => setActiveTab('overview')}
            className="text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            SolarView TV
          </button>

          {/* Zone 2: 4 single-line Navigation Links */}
          <nav className="flex items-center gap-6 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                data-tv-focusable="true"
                onClick={() => setActiveTab(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  activeTab === item.id
                    ? 'text-amber-300 border-amber-400'
                    : 'text-slate-400 border-transparent hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary Action — Virtual Mouse Toggle */}
          <div className="shrink-0">
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => toggleInputMode()}
              className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                inputMode === 'mouse'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
              }`}
            >
              <MousePointer2 className="w-4 h-4" />
              <span>{inputMode === 'mouse' ? 'Mouse Mode On' : 'Mouse Mode'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Secondary Workspace Toolbar */}
      <div className="border-b border-slate-800/60 bg-[#090D16]">
        <div className="max-w-[1440px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span>
              {session
                ? session.isDemo
                  ? `Demo Display · ${session.email}`
                  : `${session.email} · ${session.region === 'china' ? 'China API' : 'Global API'}`
                : 'Not connected to SolarmanPV'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {inputMode === 'mouse' ? 'Pointer: Virtual Mouse (M to switch)' : 'Control: TV D-Pad (M for Mouse)'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {session && (
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => selectedStationId !== null && loadStationTelemetry(selectedStationId, timeType)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin text-amber-400' : ''}`} />
                <span>Refresh</span>
              </button>
            )}

            <PWAInstallButton />

            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => setShowRemotePad((s) => !s)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Tv className="w-3.5 h-3.5 text-amber-400" />
              <span>{showRemotePad ? 'Hide Remote' : 'TV Remote'}</span>
            </button>

            {session && (
              <button
                type="button"
                data-tv-focusable="true"
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-rose-300 flex items-center gap-1.5 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6">
        {dataError && (
          <div className="mb-6 p-4 rounded-xl bg-rose-950/60 border border-rose-500/40 text-sm text-rose-200 flex items-center justify-between gap-4">
            <span>{dataError}</span>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => setDataError(null)}
              className="px-3 py-1 rounded-lg bg-rose-900/60 hover:bg-rose-900 text-xs font-medium shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'remote' ? (
          <RemoteControlView
            inputMode={inputMode}
            onToggleInputMode={toggleInputMode}
            refreshSeconds={refreshSeconds}
            onChangeRefreshSeconds={setRefreshSeconds}
            overscanPadding={overscanPadding}
            onChangeOverscanPadding={setOverscanPadding}
            showRemotePad={showRemotePad}
            onToggleRemotePad={() => setShowRemotePad((s) => !s)}
          />
        ) : activeTab === 'apk' ? (
          <ApkExportView />
        ) : !session ? (
          <LoginView
            hasEnvAutoConnect={hasEnvAutoConnect}
            onLoginSuccess={(sess) => {
              setSession(sess);
              setActiveTab('overview');
            }}
            onStartDemo={handleStartDemo}
            onRequestTvKeyboard={(field) => setTvKeyboard(field)}
          />
        ) : activeTab === 'devices' ? (
          <DevicesView
            devices={devices}
            selectedSn={selectedDeviceSn}
            telemetry={deviceTelemetry}
            alerts={alerts}
            loadingTelemetry={loadingTelemetry}
            onSelectDevice={(sn) => setSelectedDeviceSn(sn)}
          />
        ) : (
          <DashboardView
            stations={stations}
            selectedStation={selectedStation}
            realtime={realtime}
            history={history}
            timeType={timeType}
            loadingHistory={loadingHistory}
            onSelectStation={(id) => setSelectedStationId(id)}
            onChangeTimeType={(next) => setTimeType(next)}
          />
        )}
      </main>

      {/* Quiet Living Room Shortcut Hint Footer */}
      <footer className="border-t border-slate-800/70 py-3 px-6 text-center text-xs text-slate-500">
        D-Pad Arrows: Navigate · OK / Enter: Select · M: Virtual Mouse · R: Refresh · Back / Esc: Return
      </footer>

      {/* Virtual Mouse Pointer & Optional On-Screen Remote Drawer */}
      <VirtualMouseOverlay
        inputMode={inputMode}
        cursor={cursor}
        clickPulseId={clickPulseId}
        hoveredLabel={hoveredLabel}
        showRemotePad={showRemotePad}
        onCloseRemotePad={() => setShowRemotePad(false)}
        onRemoteAction={triggerRemoteKey}
      />

      {/* Offline Indicator */}
      <OfflineIndicator />

      {/* TV Remote On-Screen Keyboard */}
      {tvKeyboard && (
        <TvOnScreenKeyboard
          label={tvKeyboard.label}
          value={tvKeyboard.value}
          isPassword={tvKeyboard.isPassword}
          onChange={tvKeyboard.onChange}
          onClose={() => setTvKeyboard(null)}
        />
      )}
    </div>
  );
}

import { AlertTriangle, CheckCircle2, Cpu, RefreshCw, WifiOff } from 'lucide-react';
import type { DeviceTelemetryEntry, SolarAlert, SolarDevice } from '../types/solarman';

interface DevicesViewProps {
  devices: SolarDevice[];
  selectedSn: string | null;
  telemetry: DeviceTelemetryEntry[];
  alerts: SolarAlert[];
  loadingTelemetry: boolean;
  onSelectDevice: (deviceSn: string) => void;
}

export function DevicesView({
  devices,
  selectedSn,
  telemetry,
  alerts,
  loadingTelemetry,
  onSelectDevice,
}: DevicesViewProps) {
  const selectedDevice = devices.find((d) => d.deviceSn === selectedSn) ?? devices[0] ?? null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Equipment Roster */}
      <section className="lg:col-span-5 rounded-2xl bg-[#0F172A] border border-slate-800 p-6">
        <h2 className="text-xl font-semibold text-white mb-1">Station Equipment</h2>
        <p className="text-sm text-slate-400 mb-5">Select an inverter, battery, or logger with OK to inspect live telemetry</p>

        {devices.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400 border border-dashed border-slate-800 rounded-xl">
            No devices registered to this solar station.
          </div>
        ) : (
          <div className="space-y-2.5">
            {devices.map((device) => {
              const isSelected = selectedDevice?.deviceSn === device.deviceSn;
              const online = device.connectStatus === 1;
              return (
                <button
                  key={device.deviceSn}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => onSelectDevice(device.deviceSn)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors flex items-center justify-between gap-4 ${
                    isSelected
                      ? 'bg-amber-500/10 border-amber-500/60 text-white'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-base font-semibold truncate">
                      <Cpu className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="truncate">{device.productName || device.deviceType}</span>
                    </div>
                    <p className="text-xs font-mono-tabular text-slate-400 mt-1">
                      {device.deviceType} · SN {device.deviceSn}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-medium shrink-0">
                    {online ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-300">Online</span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="w-4 h-4 text-rose-400" />
                        <span className="text-rose-300">Offline</span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Right: Live Telemetry + Alerts */}
      <section className="lg:col-span-7 space-y-6">
        <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-xl font-semibold text-white">
                {selectedDevice ? selectedDevice.productName || selectedDevice.deviceType : 'Device Telemetry'}
              </h2>
              {selectedDevice && (
                <p className="text-xs font-mono-tabular text-slate-400 mt-0.5">
                  Serial: {selectedDevice.deviceSn}
                </p>
              )}
            </div>
            {loadingTelemetry && <RefreshCw className="w-4 h-4 text-amber-400 animate-spin" />}
          </div>

          {loadingTelemetry ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-20 rounded-xl bg-slate-900 animate-pulse" />
              ))}
            </div>
          ) : telemetry.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              Select a device to load live register measurements.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {telemetry.map((item) => (
                <div
                  key={item.key + item.name}
                  className="p-3.5 rounded-xl bg-slate-900/75 border border-slate-800/90"
                >
                  <p className="text-xs text-slate-400 truncate" title={item.name}>
                    {item.name}
                  </p>
                  <p className="text-lg font-bold font-mono-tabular text-white mt-1.5">
                    {item.value}
                    {item.unit ? <span className="text-xs font-normal text-slate-400 ml-1">{item.unit}</span> : null}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Station Alerts */}
        <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6">
          <h3 className="text-lg font-semibold text-white mb-3">Recent Plant Alerts</h3>
          {alerts.length === 0 ? (
            <div className="flex items-center gap-2.5 text-sm text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              <span>No active inverter or grid faults reported.</span>
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {alerts.map((al, i) => (
                <div key={String(al.alertId ?? i)} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-100 truncate">{al.alertName}</p>
                      <p className="text-xs font-mono-tabular text-slate-400">
                        {al.deviceSn || 'Plant'} · {al.status || 'Active'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-400 shrink-0">
                    {al.alertTime ? new Date(al.alertTime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

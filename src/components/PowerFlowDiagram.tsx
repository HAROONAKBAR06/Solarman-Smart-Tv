import { BatteryCharging, Home, Sun, UtilityPole, Zap } from 'lucide-react';
import type { SolarRealTimeData } from '../types/solarman';

interface PowerFlowDiagramProps {
  realtime: SolarRealTimeData;
}

function formatWatts(w: number): string {
  const abs = Math.abs(w);
  if (abs >= 1000) {
    return `${(w / 1000).toFixed(2)} kW`;
  }
  return `${Math.round(w)} W`;
}

export function PowerFlowDiagram({ realtime }: PowerFlowDiagramProps) {
  const pvW = Math.max(0, realtime.generationPower || 0);
  const homeW = Math.max(0, realtime.usePower || 0);
  const chargeW = Math.max(0, realtime.chargePower || 0);
  const dischargeW = Math.max(0, realtime.dischargePower || 0);
  const gridW = realtime.gridPower || 0;
  const soc = Math.max(0, Math.min(100, Math.round(realtime.batterySoc || 0)));

  const isExporting = gridW > 20;
  const isImporting = gridW < -20;
  const batteryActive = chargeW > 20 || dischargeW > 20;

  return (
    <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Live Energy Flow</h2>
          <p className="text-sm text-slate-400">Real-time power distribution across array, battery, home, and grid</p>
        </div>
        <span className="font-mono-tabular text-xs text-slate-400">
          {pvW > 0 ? 'Generating' : 'Standby'}
        </span>
      </div>

      {/* Responsive SVG + Node Flow */}
      <div className="relative w-full aspect-[16/10] min-h-[300px] flex items-center justify-center">
        <svg viewBox="0 0 640 380" className="w-full h-full" role="img" aria-label="Live Solar Power Flow">
          {/* Connecting conduits */}
          {/* Top (Solar) to Center (Inverter) */}
          <line x1="320" y1="88" x2="320" y2="155" stroke="#1E293B" strokeWidth="6" strokeLinecap="round" />
          {pvW > 15 && (
            <line
              x1="320"
              y1="88"
              x2="320"
              y2="155"
              stroke="#F59E0B"
              strokeWidth="4"
              strokeLinecap="round"
              className="energy-flow-line"
            />
          )}

          {/* Left (Battery) to Center (Inverter) */}
          <line x1="145" y1="190" x2="275" y2="190" stroke="#1E293B" strokeWidth="6" strokeLinecap="round" />
          {chargeW > 20 && (
            <line
              x1="275"
              y1="190"
              x2="145"
              y2="190"
              stroke="#10B981"
              strokeWidth="4"
              strokeLinecap="round"
              className="energy-flow-line"
            />
          )}
          {dischargeW > 20 && (
            <line
              x1="145"
              y1="190"
              x2="275"
              y2="190"
              stroke="#34D399"
              strokeWidth="4"
              strokeLinecap="round"
              className="energy-flow-line"
            />
          )}

          {/* Center (Inverter) to Right (Home) */}
          <line x1="365" y1="190" x2="495" y2="190" stroke="#1E293B" strokeWidth="6" strokeLinecap="round" />
          {homeW > 15 && (
            <line
              x1="365"
              y1="190"
              x2="495"
              y2="190"
              stroke="#38BDF8"
              strokeWidth="4"
              strokeLinecap="round"
              className="energy-flow-line"
            />
          )}

          {/* Center (Inverter) to Bottom (Grid) */}
          <line x1="320" y1="225" x2="320" y2="292" stroke="#1E293B" strokeWidth="6" strokeLinecap="round" />
          {isExporting && (
            <line
              x1="320"
              y1="225"
              x2="320"
              y2="292"
              stroke="#34D399"
              strokeWidth="4"
              strokeLinecap="round"
              className="energy-flow-line"
            />
          )}
          {isImporting && (
            <line
              x1="320"
              y1="292"
              x2="320"
              y2="225"
              stroke="#FB7185"
              strokeWidth="4"
              strokeLinecap="round"
              className="energy-flow-line"
            />
          )}
        </svg>

        {/* Top Node: Solar PV */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-48 rounded-xl bg-[#111C31] border border-amber-500/35 px-4 py-2.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
            <Sun className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Solar Array</p>
            <p className="text-lg font-bold font-mono-tabular text-amber-300 truncate">{formatWatts(pvW)}</p>
          </div>
        </div>

        {/* Left Node: Battery */}
        <div className="absolute left-2 top-1/2 -translate-y-1/2 w-44 rounded-xl bg-[#111C31] border border-emerald-500/35 px-4 py-2.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
            <BatteryCharging className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">
              {chargeW > 20 ? 'Charging' : dischargeW > 20 ? 'Discharging' : 'Battery'} · {soc}%
            </p>
            <p className="text-lg font-bold font-mono-tabular text-emerald-300 truncate">
              {batteryActive ? formatWatts(chargeW > 20 ? chargeW : dischargeW) : `${soc}% SOC`}
            </p>
          </div>
        </div>

        {/* Center Node: Inverter */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-2xl bg-[#162238] border border-slate-600 flex flex-col items-center justify-center shadow-lg">
          <Zap className="w-6 h-6 text-amber-400 mb-1" />
          <span className="text-xs font-semibold text-slate-200">Inverter</span>
        </div>

        {/* Right Node: Home Load */}
        <div className="absolute right-2 top-1/2 -translate-y-1/2 w-44 rounded-xl bg-[#111C31] border border-sky-500/35 px-4 py-2.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
            <Home className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Home Load</p>
            <p className="text-lg font-bold font-mono-tabular text-sky-300 truncate">{formatWatts(homeW)}</p>
          </div>
        </div>

        {/* Bottom Node: Utility Grid */}
        <div
          className={`absolute bottom-2 left-1/2 -translate-x-1/2 w-48 rounded-xl bg-[#111C31] border px-4 py-2.5 flex items-center gap-3 ${
            isImporting ? 'border-rose-500/40' : 'border-emerald-500/35'
          }`}
        >
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              isImporting ? 'bg-rose-500/15 text-rose-400' : 'bg-emerald-500/15 text-emerald-400'
            }`}
          >
            <UtilityPole className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">
              {isExporting ? 'Exporting to Grid' : isImporting ? 'Importing Grid' : 'Grid Balanced'}
            </p>
            <p
              className={`text-lg font-bold font-mono-tabular truncate ${
                isImporting ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              {formatWatts(Math.abs(gridW))}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

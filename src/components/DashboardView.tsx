import { Battery, Home, Sun, UtilityPole } from 'lucide-react';
import type { SolarHistoryPoint, SolarRealTimeData, SolarStation } from '../types/solarman';
import { PowerFlowDiagram } from './PowerFlowDiagram';
import { SolarCharts } from './SolarCharts';

interface DashboardViewProps {
  stations: SolarStation[];
  selectedStation: SolarStation | null;
  realtime: SolarRealTimeData | null;
  history: SolarHistoryPoint[];
  timeType: 1 | 2 | 3 | 4;
  loadingHistory: boolean;
  onSelectStation: (stationId: number) => void;
  onChangeTimeType: (next: 1 | 2 | 3 | 4) => void;
}

function formatKw(watts?: number): string {
  const w = watts ?? 0;
  return (w / 1000).toFixed(2);
}

export function DashboardView({
  stations,
  selectedStation,
  realtime,
  history,
  timeType,
  loadingHistory,
  onSelectStation,
  onChangeTimeType,
}: DashboardViewProps) {
  const rt: SolarRealTimeData = realtime ?? {
    generationPower: selectedStation?.generationPower ?? 0,
    usePower: selectedStation?.usePower ?? 0,
    gridPower: selectedStation?.gridPower ?? 0,
    chargePower: 0,
    dischargePower: 0,
    batterySoc: selectedStation?.batterySoc ?? 0,
    generationTotal: selectedStation?.generationTotal ?? 0,
  };

  const gridExporting = (rt.gridPower ?? 0) >= 0;
  const lastUpdated = rt.lastUpdateTime
    ? new Date(rt.lastUpdateTime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : 'Live';

  return (
    <div className="space-y-6">
      {/* Station Header & Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-white">
            {selectedStation?.name || 'Solar Plant Overview'}
          </h1>
          <p className="text-sm text-slate-400 mt-1 font-mono-tabular">
            {selectedStation?.locationAddress || 'SolarmanPV Plant'} ·{' '}
            {selectedStation?.installedCapacity ? `${selectedStation.installedCapacity} kWp` : 'PV Array'} · Updated{' '}
            {lastUpdated}
          </p>
        </div>

        {stations.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            {stations.map((st) => (
              <button
                key={st.id}
                type="button"
                data-tv-focusable="true"
                onClick={() => onSelectStation(st.id)}
                className={`px-4 py-2 rounded-xl text-sm font-medium border whitespace-nowrap shrink-0 transition-colors ${
                  selectedStation?.id === st.id
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                    : 'bg-[#0F172A] text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                }`}
              >
                {st.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 4-Column 10-Foot KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
            <span>Solar Generation</span>
            <Sun className="w-5 h-5 text-amber-400" />
          </div>
          <p className="text-4xl font-bold font-mono-tabular text-amber-300">
            {formatKw(rt.generationPower)} <span className="text-lg font-medium text-slate-400">kW</span>
          </p>
          <p className="text-xs font-mono-tabular text-slate-400 mt-2">
            Today {(rt.generationToday ?? 0).toFixed(1)} kWh · Total {(rt.generationTotal ?? 0).toLocaleString()} kWh
          </p>
        </div>

        <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
            <span>Home Consumption</span>
            <Home className="w-5 h-5 text-sky-400" />
          </div>
          <p className="text-4xl font-bold font-mono-tabular text-sky-300">
            {formatKw(rt.usePower)} <span className="text-lg font-medium text-slate-400">kW</span>
          </p>
          <p className="text-xs font-mono-tabular text-slate-400 mt-2">
            Today {(rt.useToday ?? 0).toFixed(1)} kWh consumed
          </p>
        </div>

        <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
            <span>Battery Storage</span>
            <Battery className="w-5 h-5 text-emerald-400" />
          </div>
          <p className="text-4xl font-bold font-mono-tabular text-emerald-300">
            {Math.round(rt.batterySoc ?? 0)} <span className="text-lg font-medium text-slate-400">%</span>
          </p>
          <p className="text-xs font-mono-tabular text-slate-400 mt-2">
            {rt.chargePower > 20
              ? `Charging +${formatKw(rt.chargePower)} kW`
              : rt.dischargePower > 20
              ? `Discharging -${formatKw(rt.dischargePower)} kW`
              : 'Idle · Ready'}
          </p>
        </div>

        <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
            <span>{gridExporting ? 'Grid Feed-In' : 'Grid Import'}</span>
            <UtilityPole className={`w-5 h-5 ${gridExporting ? 'text-emerald-400' : 'text-rose-400'}`} />
          </div>
          <p className={`text-4xl font-bold font-mono-tabular ${gridExporting ? 'text-emerald-300' : 'text-rose-300'}`}>
            {formatKw(Math.abs(rt.gridPower ?? 0))}{' '}
            <span className="text-lg font-medium text-slate-400">kW</span>
          </p>
          <p className="text-xs font-mono-tabular text-slate-400 mt-2">
            Exported {(rt.gridToday ?? 0).toFixed(1)} kWh · Bought {(rt.buyToday ?? 0).toFixed(1)} kWh
          </p>
        </div>
      </div>

      {/* Main 2-Column Living Room Centerpiece */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-5">
          <PowerFlowDiagram realtime={rt} />
        </div>
        <div className="xl:col-span-7">
          <SolarCharts
            points={history}
            timeType={timeType}
            onChangeTimeType={onChangeTimeType}
            loading={loadingHistory}
          />
        </div>
      </div>
    </div>
  );
}

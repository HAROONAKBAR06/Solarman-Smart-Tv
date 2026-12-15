import { useState } from 'react';
import type { SolarHistoryPoint } from '../types/solarman';

interface SolarChartsProps {
  points: SolarHistoryPoint[];
  timeType: 1 | 2 | 3 | 4;
  onChangeTimeType: (next: 1 | 2 | 3 | 4) => void;
  loading?: boolean;
}

const TIME_OPTIONS: { id: 1 | 2 | 3 | 4; label: string; unit: string }[] = [
  { id: 1, label: 'Today', unit: 'W' },
  { id: 2, label: 'Month', unit: 'kWh' },
  { id: 3, label: 'Year', unit: 'kWh' },
  { id: 4, label: 'Lifetime', unit: 'kWh' },
];

export function SolarCharts({ points, timeType, onChangeTimeType, loading }: SolarChartsProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const activeOption = TIME_OPTIONS.find((t) => t.id === timeType) ?? TIME_OPTIONS[0];

  const isPowerMode = timeType === 1;
  const genValues = points.map((p) => (isPowerMode ? p.generationPower ?? 0 : p.generationValue ?? 0));
  const useValues = points.map((p) => (isPowerMode ? p.usePower ?? 0 : p.useValue ?? 0));
  const maxVal = Math.max(10, ...genValues, ...useValues) * 1.15;

  const width = 680;
  const height = 270;
  const padL = 54;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const getX = (i: number) => {
    if (points.length <= 1) return padL + chartW / 2;
    return padL + (i / (points.length - 1)) * chartW;
  };
  const getY = (val: number) => padT + chartH - (val / maxVal) * chartH;

  const buildPath = (vals: number[]) => {
    if (vals.length === 0) return '';
    return vals
      .map((v, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(v).toFixed(1)}`)
      .join(' ');
  };

  const buildArea = (vals: number[]) => {
    if (vals.length === 0) return '';
    const line = buildPath(vals);
    const lastX = getX(vals.length - 1).toFixed(1);
    const firstX = getX(0).toFixed(1);
    const baseY = (padT + chartH).toFixed(1);
    return `${line} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  };

  const activeIndex = hoverIdx !== null && hoverIdx < points.length ? hoverIdx : points.length > 0 ? points.length - 1 : null;
  const activePoint = activeIndex !== null ? points[activeIndex] : null;

  return (
    <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-xl font-semibold text-white">
            {isPowerMode ? 'Intraday Power Curve' : 'Energy Yield & Consumption'}
          </h2>
          <p className="text-sm text-slate-400">
            Hover with Virtual Mouse or switch timeframes with D-Pad
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
          {TIME_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-tv-focusable="true"
              onClick={() => onChangeTimeType(opt.id)}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                timeType === opt.id
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live readout header for hovered / latest point */}
      <div className="flex flex-wrap items-center gap-6 mb-3 text-sm">
        <div className="flex items-center gap-2">
          <span className="w-3 h-0.5 bg-amber-400 inline-block" />
          <span className="text-slate-400">Solar:</span>
          <span className="font-mono-tabular font-semibold text-amber-300">
            {activePoint
              ? `${(isPowerMode ? activePoint.generationPower ?? 0 : activePoint.generationValue ?? 0).toLocaleString()} ${activeOption.unit}`
              : '—'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-0.5 bg-sky-400 inline-block" />
          <span className="text-slate-400">Home Load:</span>
          <span className="font-mono-tabular font-semibold text-sky-300">
            {activePoint
              ? `${(isPowerMode ? activePoint.usePower ?? 0 : activePoint.useValue ?? 0).toLocaleString()} ${activeOption.unit}`
              : '—'}
          </span>
        </div>
        {activePoint && (
          <span className="text-xs font-mono-tabular text-slate-400 ml-auto">
            {activePoint.label}
          </span>
        )}
      </div>

      {loading ? (
        <div className="h-[270px] rounded-xl bg-slate-900/60 border border-slate-800/60 animate-pulse flex items-center justify-center text-sm text-slate-400">
          Loading solar curve...
        </div>
      ) : points.length === 0 ? (
        <div className="h-[270px] rounded-xl bg-slate-900/40 border border-slate-800 flex items-center justify-center text-sm text-slate-400">
          No historical samples recorded for this timeframe yet.
        </div>
      ) : (
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto select-none"
            onMouseLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id="solarAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id="loadAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = padT + chartH * (1 - t);
              const labelVal = Math.round(maxVal * t);
              return (
                <g key={t}>
                  <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#1E293B" strokeWidth="1" />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 text-[11px] font-mono-tabular"
                  >
                    {labelVal >= 1000 && isPowerMode ? `${(labelVal / 1000).toFixed(1)}k` : labelVal}
                  </text>
                </g>
              );
            })}

            {isPowerMode ? (
              <>
                <path d={buildArea(genValues)} fill="url(#solarAreaGrad)" />
                <path d={buildArea(useValues)} fill="url(#loadAreaGrad)" />
                <path d={buildPath(useValues)} fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinejoin="round" />
                <path d={buildPath(genValues)} fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinejoin="round" />
              </>
            ) : (
              points.map((pt, i) => {
                const slotW = chartW / Math.max(1, points.length);
                const barW = Math.min(20, Math.max(5, slotW * 0.34));
                const centerX = padL + i * slotW + slotW / 2;
                const genH = ((pt.generationValue ?? 0) / maxVal) * chartH;
                const useH = ((pt.useValue ?? 0) / maxVal) * chartH;
                return (
                  <g key={pt.label}>
                    <rect
                      x={centerX - barW - 1.5}
                      y={padT + chartH - genH}
                      width={barW}
                      height={Math.max(2, genH)}
                      rx="3"
                      fill="#F59E0B"
                    />
                    <rect
                      x={centerX + 1.5}
                      y={padT + chartH - useH}
                      width={barW}
                      height={Math.max(2, useH)}
                      rx="3"
                      fill="#38BDF8"
                    />
                  </g>
                );
              })
            )}

            {/* Hover / Focus vertical marker & hit columns */}
            {activeIndex !== null && isPowerMode && (
              <g>
                <line
                  x1={getX(activeIndex)}
                  y1={padT}
                  x2={getX(activeIndex)}
                  y2={padT + chartH}
                  stroke="#94A3B8"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <circle
                  cx={getX(activeIndex)}
                  cy={getY(genValues[activeIndex])}
                  r="5"
                  fill="#F59E0B"
                  stroke="#090D16"
                  strokeWidth="2"
                />
                <circle
                  cx={getX(activeIndex)}
                  cy={getY(useValues[activeIndex])}
                  r="4.5"
                  fill="#38BDF8"
                  stroke="#090D16"
                  strokeWidth="2"
                />
              </g>
            )}

            {/* X-axis labels */}
            {points.map((pt, i) => {
              const step = Math.max(1, Math.ceil(points.length / 7));
              if (i % step !== 0 && i !== points.length - 1) return null;
              const x = isPowerMode
                ? getX(i)
                : padL + (i * chartW) / Math.max(1, points.length) + chartW / Math.max(1, points.length) / 2;
              return (
                <text
                  key={`${pt.label}-${i}`}
                  x={x}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-slate-400 text-[11px] font-mono-tabular"
                >
                  {pt.label}
                </text>
              );
            })}

            {/* Interactive Hover Bands for Virtual Mouse & Real Mouse */}
            {points.map((pt, i) => {
              const bandW = chartW / Math.max(1, points.length);
              const bx = padL + i * bandW;
              return (
                <rect
                  key={`hit-${pt.label}-${i}`}
                  x={bx}
                  y={padT}
                  width={bandW}
                  height={chartH}
                  fill="transparent"
                  onMouseEnter={() => setHoverIdx(i)}
                  onMouseMove={() => setHoverIdx(i)}
                />
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}

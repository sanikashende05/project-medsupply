import React, { useState } from 'react';
import { TrendingDown, AlertCircle } from 'lucide-react';

export default function ForecastChartCard({ forecast, demandMultiplier, theme }) {
  const { horizons, series } = forecast;
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [hiddenIds, setHiddenIds] = useState({});
  const isDark = theme === 'dark';

  const visibleSeries = series.filter((s) => !hiddenIds[s.medicineId]);
  const maxStock = Math.max(
    25,
    ...series.flatMap((s) => s.points.map((p) => p.projectedUnits))
  );
  const yCeiling = Math.ceil(maxStock / 10) * 10;

  // SVG coordinate space
  const width = 460;
  const height = 215;
  const pad = { top: 20, right: 20, bottom: 30, left: 38 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const getX = (idx) => pad.left + (idx / (horizons.length - 1)) * plotW;
  const getY = (val) => pad.top + plotH - (val / yCeiling) * plotH;

  const toggleSeries = (medId) => {
    setHiddenIds((prev) => ({ ...prev, [medId]: !prev[medId] }));
  };

  const activeHorizonIndex = hoveredIndex ?? 1;
  const activeHorizon = horizons[activeHorizonIndex];

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-cyan-500/15 dark:bg-[#0b152d]/90 dark:shadow-lg dark:shadow-black/25 transition-colors">
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Predictive Stockout Forecast
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Projected depletion at priority clinics ({demandMultiplier}x demand)
            </p>
          </div>
          <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 font-mono text-xs font-medium text-sky-700 dark:border-slate-700 dark:bg-slate-900/90 dark:text-cyan-300">
            14-Day View
          </span>
        </div>

        {/* Stockout Callout Badges */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {series.map((item) => {
            const isCritical = item.daysToStockout <= 7;
            const isHidden = Boolean(hiddenIds[item.medicineId]);
            return (
              <button
                key={item.medicineId}
                type="button"
                onClick={() => toggleSeries(item.medicineId)}
                className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                  isHidden
                    ? 'border-slate-200 bg-slate-50 opacity-50 dark:border-slate-800 dark:bg-slate-900/40'
                    : isCritical
                      ? 'border-rose-200 bg-rose-50/70 hover:bg-rose-50 dark:border-rose-500/35 dark:bg-rose-500/10 dark:hover:bg-rose-500/15'
                      : 'border-slate-200 bg-slate-50/80 hover:border-sky-300 dark:border-slate-700/70 dark:bg-slate-900/70 dark:hover:border-cyan-400/40'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {item.shortName}
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-medium">
                  <span
                    className={`font-mono font-bold ${
                      isCritical
                        ? 'text-rose-700 dark:text-rose-300'
                        : 'text-sky-700 dark:text-cyan-300'
                    }`}
                  >
                    ~{item.daysToStockout} days left
                  </span>
                  <span className="mt-0.5 block font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {item.currentStock} in stock
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Multi-line Interactive SVG Chart */}
        <div className="relative mt-5">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full overflow-visible"
            role="img"
            aria-label="Predictive Stockout Forecast chart for Medicine X, Y, and Z"
          >
            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const yVal = Math.round(yCeiling * ratio);
              const yPos = getY(yVal);
              const gridStroke =
                ratio === 0
                  ? isDark
                    ? 'rgba(244,63,94,0.48)'
                    : 'rgba(225,29,72,0.45)'
                  : isDark
                    ? 'rgba(148,163,184,0.14)'
                    : '#e2e8f0';
              return (
                <g key={ratio}>
                  <line
                    x1={pad.left}
                    y1={yPos}
                    x2={width - pad.right}
                    y2={yPos}
                    stroke={gridStroke}
                    strokeDasharray={ratio === 0 ? '4 4' : '2 3'}
                    strokeWidth={1}
                  />
                  <text
                    x={pad.left - 8}
                    y={yPos + 3}
                    textAnchor="end"
                    fill={isDark ? '#64748b' : '#64748b'}
                    className="font-mono text-[10px]"
                  >
                    {yVal}
                  </text>
                </g>
              );
            })}

            {/* Stockout zero threshold label */}
            <text
              x={width - pad.right}
              y={getY(0) - 6}
              textAnchor="end"
              fill={isDark ? 'rgba(251,113,133,0.85)' : '#be123c'}
              className="font-mono text-[9px] font-semibold"
            >
              STOCKOUT THRESHOLD (0)
            </text>

            {/* Vertical hover guide */}
            {hoveredIndex !== null && (
              <line
                x1={getX(hoveredIndex)}
                y1={pad.top}
                x2={getX(hoveredIndex)}
                y2={height - pad.bottom}
                stroke={isDark ? 'rgba(56,189,248,0.4)' : 'rgba(2,132,199,0.35)'}
                strokeWidth={1.2}
                strokeDasharray="3 3"
              />
            )}

            {/* Series lines + points */}
            {visibleSeries.map((s) => {
              const pathD = s.points
                .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx)} ${getY(p.projectedUnits)}`)
                .join(' ');

              return (
                <g key={s.medicineId}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={2.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {s.points.map((p, idx) => {
                    const isFocused = hoveredIndex === idx;
                    const hitZero = p.projectedUnits === 0;
                    return (
                      <circle
                        key={p.key}
                        cx={getX(idx)}
                        cy={getY(p.projectedUnits)}
                        r={isFocused ? 5.5 : hitZero ? 4.2 : 3.8}
                        fill={hitZero ? '#e11d48' : isDark ? '#0b152d' : '#ffffff'}
                        stroke={s.color}
                        strokeWidth={2.2}
                      />
                    );
                  })}
                </g>
              );
            })}

            {/* X-axis labels & interactive hover columns */}
            {horizons.map((h, idx) => {
              const colWidth = plotW / horizons.length;
              const isActiveCol = hoveredIndex === idx;
              return (
                <g key={h.key}>
                  <text
                    x={getX(idx)}
                    y={height - 6}
                    textAnchor="middle"
                    fill={
                      isActiveCol
                        ? isDark
                          ? '#67e8f9'
                          : '#0369a1'
                        : isDark
                          ? '#94a3b8'
                          : '#475569'
                    }
                    className="font-sans text-[11px] font-medium"
                  >
                    {h.label}
                  </text>
                  <rect
                    x={getX(idx) - colWidth / 2}
                    y={pad.top}
                    width={colWidth}
                    height={plotH + 22}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onClick={() => setHoveredIndex(idx === hoveredIndex ? null : idx)}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Interactive Inspection Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-[#071024]/90">
        <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
          <AlertCircle className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
          <span>{activeHorizon.label} Forecast:</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono">
          {series.map((s) => (
            <span key={s.medicineId} className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              <span className="text-slate-500 dark:text-slate-400">
                {s.shortName.replace('Medicine ', 'Med ')}:
              </span>
              <span
                className={
                  s.points[activeHorizonIndex].projectedUnits === 0
                    ? 'font-bold text-rose-600 dark:text-rose-400'
                    : 'font-semibold text-slate-900 dark:text-white'
                }
              >
                {s.points[activeHorizonIndex].projectedUnits}
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

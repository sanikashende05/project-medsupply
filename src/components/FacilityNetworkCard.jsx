import React, { useState } from 'react';
import { Network, MapPin, Snowflake, AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react';

export default function FacilityNetworkCard({
  facilities,
  medicines,
  plans,
  selectedFacilityId,
  onSelectFacility,
  onSelectPlan,
  theme,
}) {
  const [internalSelected, setInternalSelected] = useState(facilities[0]?.id || 'fac-a');
  const activeId = selectedFacilityId || internalSelected;
  const setActiveId = onSelectFacility || setInternalSelected;
  const isDark = theme === 'dark';

  const medicineMap = Object.fromEntries(medicines.map((m) => [m.id, m]));
  const activeFacility = facilities.find((f) => f.id === activeId) || facilities[0];

  // Top 3 suggested transfer arcs to draw on the network map
  const activeRoutes = plans.slice(0, 3).map((plan) => {
    const donor = facilities.find((f) => f.id === plan.donorFacilityId);
    const receiver = facilities.find((f) => f.id === plan.receiverFacilityId);
    return { plan, donor, receiver };
  });

  const matchingPlanForFacility = plans.find(
    (p) => p.receiverFacilityId === activeFacility?.id || p.donorFacilityId === activeFacility?.id
  );

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-cyan-500/15 dark:bg-[#0b152d]/90 dark:shadow-lg dark:shadow-black/25 transition-colors">
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Network className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Facility Inventory Overview
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Select a clinic or hub to view stock levels and transfer routes
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              Surplus
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-700 dark:text-rose-300">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500 dark:bg-rose-400" />
              At Risk
            </span>
          </div>
        </div>

        {/* Interactive Facility Network Map */}
        <div className="relative mt-4 h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 bg-[radial-gradient(circle_at_50%_45%,rgba(14,165,233,0.08),transparent_70%)] dark:border-slate-800/90 dark:bg-[#060d1f] dark:bg-[radial-gradient(circle_at_50%_45%,rgba(56,189,248,0.10),transparent_70%)]">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {[20, 40, 60, 80].map((v) => (
              <g key={v}>
                <line
                  x1={v}
                  y1={0}
                  x2={v}
                  y2={100}
                  stroke={isDark ? 'rgba(148,163,184,0.07)' : 'rgba(148,163,184,0.22)'}
                  strokeWidth={0.4}
                />
                <line
                  x1={0}
                  y1={v}
                  x2={100}
                  y2={v}
                  stroke={isDark ? 'rgba(148,163,184,0.07)' : 'rgba(148,163,184,0.22)'}
                  strokeWidth={0.4}
                />
              </g>
            ))}

            {/* Base mesh links */}
            {facilities.map((fac, i) =>
              facilities.slice(i + 1).map((other) => (
                <line
                  key={`${fac.id}-${other.id}`}
                  x1={fac.x}
                  y1={fac.y}
                  x2={other.x}
                  y2={other.y}
                  stroke={isDark ? 'rgba(56,189,248,0.10)' : 'rgba(100,116,139,0.16)'}
                  strokeWidth={0.35}
                />
              ))
            )}

            {/* Highlighted AI transfer routes */}
            {activeRoutes.map(({ plan, donor, receiver }) => {
              if (!donor || !receiver) return null;
              const isRelated =
                activeFacility?.id === donor.id || activeFacility?.id === receiver.id;
              return (
                <line
                  key={plan.id}
                  x1={donor.x}
                  y1={donor.y}
                  x2={receiver.x}
                  y2={receiver.y}
                  stroke={
                    isRelated
                      ? isDark
                        ? '#22d3ee'
                        : '#0284c7'
                      : isDark
                        ? 'rgba(16,185,129,0.55)'
                        : 'rgba(5,150,105,0.55)'
                  }
                  strokeWidth={isRelated ? 1.15 : 0.75}
                  strokeDasharray="2.2 1.6"
                />
              );
            })}
          </svg>

          {/* Clickable Facility Nodes */}
          {facilities.map((fac) => {
            const isSelected = fac.id === activeFacility?.id;
            const isAtRisk = fac.nodeState === 'at-risk';
            const isSurplus = fac.nodeState === 'surplus';
            const spotlightMed = fac.spotlightLot
              ? medicineMap[fac.spotlightLot.medicineId]
              : null;
            const spotlightQty = fac.spotlightLot ? fac.spotlightLot.stock : fac.totalUnits;
            const unitLabel = spotlightMed?.unit || 'units';

            return (
              <button
                key={fac.id}
                type="button"
                onClick={() => setActiveId(fac.id)}
                style={{ left: `${fac.x}%`, top: `${fac.y}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
              >
                <div className="relative flex flex-col items-center">
                  {isAtRisk && (
                    <span className="animate-pulse-ring absolute -top-1 h-8 w-8 rounded-full bg-rose-500/30" />
                  )}
                  <div
                    className={`relative flex h-7 w-7 items-center justify-center rounded-full border-2 transition-transform group-hover:scale-110 ${
                      isSelected
                        ? 'scale-115 ring-2 ring-sky-500/50 dark:ring-cyan-300/60'
                        : ''
                    } ${
                      isAtRisk
                        ? 'border-rose-200 bg-rose-600 text-white shadow-md shadow-rose-900/25 dark:border-rose-300 dark:bg-rose-500/90'
                        : isSurplus
                          ? 'border-emerald-200 bg-emerald-600 text-white shadow-md shadow-emerald-900/20 dark:border-emerald-300 dark:bg-emerald-500/90 dark:text-slate-950'
                          : 'border-sky-200 bg-sky-600 text-white dark:border-cyan-300 dark:bg-cyan-500/85 dark:text-slate-950'
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                  </div>

                  {/* Node pill label */}
                  <div
                    className={`mt-1 whitespace-nowrap rounded-lg border px-2 py-0.5 text-[10.5px] font-semibold shadow-xs backdrop-blur-xs transition-colors ${
                      isSelected
                        ? 'border-sky-400 bg-white text-slate-900 dark:border-cyan-400/60 dark:bg-[#0d1c3c] dark:text-white'
                        : isAtRisk
                          ? 'border-rose-200 bg-rose-50/95 text-rose-900 dark:border-rose-500/40 dark:bg-[#1c0f1d]/90 dark:text-rose-200'
                          : isSurplus
                            ? 'border-emerald-200 bg-emerald-50/95 text-emerald-900 dark:border-emerald-500/40 dark:bg-[#0a1f22]/90 dark:text-emerald-200'
                            : 'border-slate-200 bg-white/95 text-slate-800 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200'
                    }`}
                  >
                    {fac.shortName} • {spotlightQty} {unitLabel}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Facility Details Drawer */}
      {activeFacility && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-[#071024]/95">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {activeFacility.name}
                </span>
                {activeFacility.coldChainCapable && (
                  <span
                    className="inline-flex items-center gap-1 rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-sky-800 dark:bg-sky-500/15 dark:text-sky-300"
                    title="Cold-chain storage verified"
                  >
                    <Snowflake className="h-3 w-3" />
                    2–8°C Cold-Chain
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {activeFacility.type} • {activeFacility.region} • Serves{' '}
                {activeFacility.catchmentPop.toLocaleString()} residents
              </div>
            </div>

            {matchingPlanForFacility && onSelectPlan && (
              <button
                type="button"
                onClick={() => onSelectPlan(matchingPlanForFacility.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 dark:border-cyan-400/35 dark:bg-cyan-500/15 dark:text-cyan-200 dark:hover:bg-cyan-500/25 transition-colors"
              >
                <span>Inspect Route</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {activeFacility.lots.slice(0, 4).map((lot) => {
              const med = medicineMap[lot.medicineId];
              const isCrit = lot.label === 'Critical';
              const isWarn = lot.label === 'Expiring Risk';
              return (
                <div
                  key={lot.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800/90 dark:bg-slate-900/60"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-slate-800 dark:text-slate-200">
                      {med?.code || lot.medicineId}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {lot.stock} {med?.unit || 'units'}
                    </div>
                  </div>
                  <span
                    className={`ml-2 inline-flex shrink-0 items-center gap-1 font-mono text-xs font-semibold ${
                      isCrit
                        ? 'text-rose-700 dark:text-rose-400'
                        : isWarn
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {isCrit ? (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    ~{lot.daysLeft}d left
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

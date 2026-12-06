import React from 'react';
import { ShieldCheck, Recycle, HeartPulse, Sparkles } from 'lucide-react';

export default function ExpectedImpactCard({ impact, demandMultiplier }) {
  const isSurge = demandMultiplier > 1;

  const metrics = [
    {
      label: 'Stockout Risk Reduction',
      value: `${impact.stockoutRiskReductionPct}%`,
      detail: `${impact.resolvedCount} lot(s) stabilized • ${impact.currentAtRisk} critical remaining`,
      progress: impact.stockoutRiskReductionPct,
      icon: ShieldCheck,
      barColor: 'from-sky-500 to-emerald-500 dark:from-cyan-400 dark:to-emerald-400',
      iconColor:
        'text-sky-700 bg-sky-50 ring-sky-200 dark:text-cyan-300 dark:bg-cyan-500/15 dark:ring-cyan-400/30',
    },
    {
      label: 'Medicine Waste Prevented (FEFO)',
      value: `${impact.totalWastePreventedUnits} units`,
      detail: `~$${impact.totalValueSavedUsd.toLocaleString()} value saved (${impact.realizedFefoUnits} dispatched, ${impact.plannedFefoUnits} queued)`,
      progress: Math.min(100, Math.max(15, impact.totalWastePreventedUnits)),
      icon: Recycle,
      barColor: 'from-amber-500 to-emerald-500 dark:from-amber-400 dark:to-emerald-400',
      iconColor:
        'text-amber-700 bg-amber-50 ring-amber-200 dark:text-amber-300 dark:bg-amber-500/15 dark:ring-amber-400/30',
    },
    {
      label: 'Patient Care Continuity',
      value: `${impact.continuityPct}%`,
      detail: `${impact.patientDaysProtected.toLocaleString()} patient treatment-days safeguarded`,
      progress: impact.continuityPct,
      icon: HeartPulse,
      barColor: 'from-emerald-500 to-teal-500 dark:from-emerald-400 dark:to-teal-300',
      iconColor:
        'text-emerald-700 bg-emerald-50 ring-emerald-200 dark:text-emerald-300 dark:bg-emerald-500/15 dark:ring-emerald-400/30',
    },
  ];

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-cyan-500/15 dark:bg-[#0b152d]/90 dark:shadow-lg dark:shadow-black/25 transition-colors">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Expected Impact
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Clinical & waste-prevention impact at {isSurge ? '1.45x surge' : '1.0x normal'} demand
            </p>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
            {impact.approvedTransfersCount} approved
          </span>
        </div>

        <div className="mt-4 space-y-3.5">
          {metrics.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.label}
                className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800/90 dark:bg-[#071024]/85"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ${m.iconColor}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {m.label}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {m.detail}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 font-mono text-lg font-bold text-slate-900 dark:text-white">
                    {m.value}
                  </div>
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${m.barColor}`}
                    style={{ width: `${Math.min(100, Math.max(6, m.progress))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-xs text-slate-700 dark:border-cyan-500/20 dark:bg-cyan-500/5 dark:text-slate-300">
        {impact.totalMovedUnits > 0 ? (
          <span>
            Live update:{' '}
            <strong className="text-sky-800 dark:text-cyan-300">
              {impact.totalMovedUnits} units
            </strong>{' '}
            reallocated across clinics in this session.
          </span>
        ) : (
          <span>
            Approve a transfer in the Smart Redistribution Plan to watch stockout risk drop live.
          </span>
        )}
      </div>
    </div>
  );
}

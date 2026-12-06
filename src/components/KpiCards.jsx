import React from 'react';
import { Pill, AlertTriangle, Clock, ArrowLeftRight } from 'lucide-react';

export default function KpiCards({
  totalMedicinesTracked,
  totalLotsCount,
  atRiskCount,
  expiringSoonCount,
  suggestedTransfersCount,
  demandMultiplier,
  onCardClick,
}) {
  const isSurge = demandMultiplier > 1;

  const cards = [
    {
      id: 'inventory',
      label: 'Total Medicines Tracked',
      value: totalMedicinesTracked,
      subtext: `${totalLotsCount} active stock lots across 5 facilities`,
      icon: Pill,
      ring: 'border-slate-200 hover:border-sky-300 dark:border-cyan-500/20 dark:hover:border-cyan-400/40',
      iconBg:
        'bg-sky-50 text-sky-700 ring-1 ring-sky-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:ring-cyan-400/30',
      valueColor: 'text-slate-900 dark:text-white',
    },
    {
      id: 'predictions',
      label: 'At Risk of Stockout',
      badge: 'within 7 days',
      value: atRiskCount,
      subtext: isSurge
        ? 'Elevated by 1.45x monsoon surge demand'
        : 'Clinic lots with 7 days or less remaining',
      icon: AlertTriangle,
      ring:
        atRiskCount > 0
          ? 'border-rose-200 hover:border-rose-300 dark:border-rose-500/30 dark:hover:border-rose-400/50'
          : 'border-emerald-200 hover:border-emerald-300 dark:border-emerald-500/25 dark:hover:border-emerald-400/45',
      iconBg:
        atRiskCount > 0
          ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/35'
          : 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/35',
      valueColor:
        atRiskCount > 0
          ? 'text-rose-600 dark:text-rose-300'
          : 'text-emerald-600 dark:text-emerald-300',
    },
    {
      id: 'expiry',
      label: 'Expiring Soon',
      badge: 'within 30 days',
      value: expiringSoonCount,
      subtext: 'Surplus lots ready for FEFO redistribution',
      icon: Clock,
      ring: 'border-amber-200 hover:border-amber-300 dark:border-amber-500/25 dark:hover:border-amber-400/45',
      iconBg:
        'bg-amber-50 text-amber-600 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30',
      valueColor: 'text-amber-600 dark:text-amber-300',
    },
    {
      id: 'redistribution',
      label: 'Suggested Transfers',
      value: suggestedTransfersCount,
      subtext:
        suggestedTransfersCount > 0
          ? 'Safe Donor → Receiver plans ready to dispatch'
          : 'All critical imbalances resolved',
      icon: ArrowLeftRight,
      ring: 'border-emerald-200 hover:border-emerald-300 dark:border-emerald-500/25 dark:hover:border-emerald-400/45',
      iconBg:
        'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30',
      valueColor: 'text-emerald-700 dark:text-emerald-300',
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onCardClick && onCardClick(card.id)}
            className={`group flex flex-col justify-between rounded-2xl border bg-white p-5 sm:p-6 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:bg-[#0b152d]/90 dark:hover:bg-[#0e1b38] dark:shadow-lg dark:shadow-black/20 ${card.ring}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {card.label}
                  </span>
                  {card.badge && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800/90 dark:text-slate-400">
                      {card.badge}
                    </span>
                  )}
                </div>
                <div className={`mt-2.5 font-mono text-3xl sm:text-4xl font-bold tracking-tight ${card.valueColor}`}>
                  {card.value}
                </div>
              </div>
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3.5 text-xs leading-relaxed text-slate-500 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-300 transition-colors">
              {card.subtext}
            </p>
          </button>
        );
      })}
    </section>
  );
}

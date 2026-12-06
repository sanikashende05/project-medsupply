import React from 'react';
import {
  Menu,
  ShieldAlert,
  CloudRain,
  Sun,
  Moon,
  RotateCcw,
  Radio,
  Activity,
} from 'lucide-react';
import { DEMAND_SCENARIOS } from '../utils/supplyEngine';

const TAB_META = {
  inventory: {
    title: 'Inventory & FEFO Lot Ledger',
    subtitle: 'Monitor on-hand stock, daily consumption rates, and earliest expiration dates across all facilities.',
  },
  predictions: {
    title: 'Shortage Predictions & AI Priority Queue',
    subtitle: 'Forecast 14-day stockout trajectories and inspect transparent AI urgency & FEFO scoring.',
  },
  redistribution: {
    title: 'Facility Network & Smart Redistribution',
    subtitle: 'Compare surplus hubs with at-risk clinics and dispatch safe transfers without breaching buffers.',
  },
  procurement: {
    title: 'Central Procurement & Replenishment',
    subtitle: 'Review vendor reorder quantities when regional reserves drop below a 21-day safety horizon.',
  },
  reports: {
    title: 'Impact Summary & Dispatch Audit Log',
    subtitle: 'Track stockout risk reduction, FEFO expiry waste prevented, and completed facility transfers.',
  },
  settings: {
    title: 'Clinical Guardrails & Engine Settings',
    subtitle: 'Configure stockout alert thresholds, donor safety buffers, and FEFO expiry lookahead windows.',
  },
};

export default function HeaderHero({
  activeTab,
  theme,
  onToggleTheme,
  scenarioKey,
  onChangeScenario,
  onResetSimulation,
  transfersApprovedCount,
  onOpenMobileMenu,
  kpis,
}) {
  const isSurge = scenarioKey === 'surge';
  const isDark = theme === 'dark';
  const activeScenario = DEMAND_SCENARIOS[scenarioKey];
  const isDashboard = activeTab === 'dashboard';
  const tabInfo = TAB_META[activeTab];

  // Shared top-right control cluster (Theme Toggle + Demand Scenario Toggle + Reset)
  const controlBar = (
    <div className="flex flex-wrap items-center gap-3">
      {/* Light / Dark Theme Toggle */}
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={`Switch to ${isDark ? 'Light' : 'Dark'} Mode`}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-all hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700/80 dark:bg-[#060d1f]/90 dark:text-slate-200 dark:hover:border-cyan-400/40 dark:hover:text-white"
      >
        {isDark ? (
          <>
            <Sun className="h-4 w-4 text-amber-300" />
            <span>Light Mode</span>
          </>
        ) : (
          <>
            <Moon className="h-4 w-4 text-slate-700" />
            <span>Dark Mode</span>
          </>
        )}
      </button>

      {/* Demand Scenario Toggle */}
      <div
        className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 shadow-inner dark:border-slate-700/80 dark:bg-[#060d1f]/90"
        role="group"
        aria-label="Demand Scenario Toggle"
      >
        <button
          type="button"
          onClick={() => onChangeScenario('normal')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
            !isSurge
              ? 'bg-white text-sky-800 shadow-xs ring-1 ring-slate-200 dark:bg-cyan-500/20 dark:text-cyan-200 dark:ring-cyan-400/40'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Activity className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-300" />
          <span>Normal Demand (1.0x)</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeScenario('surge')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
            isSurge
              ? 'bg-amber-100 text-amber-900 shadow-xs ring-1 ring-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-400/45'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <CloudRain className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
          <span>Outbreak / Monsoon Surge (1.45x)</span>
        </button>
      </div>

      {transfersApprovedCount > 0 && (
        <button
          type="button"
          onClick={onResetSimulation}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:border-sky-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-cyan-400/40 dark:hover:text-white transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset ({transfersApprovedCount})</span>
        </button>
      )}
    </div>
  );

  // Compact Page Header for the 6 non-Dashboard tabs
  if (!isDashboard && tabInfo) {
    return (
      <header className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs dark:border-cyan-500/20 dark:bg-[#0b152d]/95 dark:shadow-lg dark:shadow-black/20 transition-colors">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="mt-0.5 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:text-slate-900 dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:text-white lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                  {tabInfo.title}
                </h1>
                {isSurge && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-300">
                    <ShieldAlert className="h-3 w-3" />
                    1.45x Surge Active
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {tabInfo.subtitle}
              </p>
              {kpis && (
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>{kpis.totalMedicinesTracked} medicines tracked</span>
                  <span>•</span>
                  <span className="text-rose-600 dark:text-rose-300">
                    {kpis.atRiskCount} at risk within 7 days
                  </span>
                  <span>•</span>
                  <span className="text-emerald-700 dark:text-emerald-300">
                    {kpis.suggestedTransfersCount} suggested transfers
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col items-start gap-1.5 xl:items-end">
            {controlBar}
          </div>
        </div>
      </header>
    );
  }

  // Full Hero Banner on the Dashboard tab
  return (
    <header className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xs dark:border-cyan-500/20 dark:bg-gradient-to-br dark:from-[#0d1b38] dark:via-[#0a1630] dark:to-[#071024] dark:shadow-xl dark:shadow-black/30 transition-colors">
      {/* Subtle ambient glow (dark mode) & clean soft tint (light mode) */}
      <div
        className={`pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full blur-3xl transition-colors duration-500 ${
          isSurge
            ? 'bg-amber-200/40 dark:bg-amber-500/15'
            : 'bg-sky-100/70 dark:bg-cyan-500/15'
        }`}
      />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-indigo-100/50 blur-3xl dark:bg-indigo-500/10" />

      <div className="relative flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
        {/* Title & Subtitle */}
        <div className="max-w-3xl space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-700 hover:text-slate-900 dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:text-white lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold tracking-wide text-sky-800 dark:border-cyan-400/25 dark:bg-cyan-500/10 dark:text-cyan-300">
              <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-600 dark:text-emerald-400" />
              LIVE LAST-MILE COMMAND
            </span>

            {isSurge && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                SURGE MODE: +45% BURN RATE
              </span>
            )}
          </div>

          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            The Last-Mile Healthcare Crisis — Preventing Essential Medicine Stockouts Before They Happen
          </h1>

          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300/90">
            An AI-powered platform to predict shortages, identify surplus, and intelligently redistribute medicine across healthcare facilities.
          </p>
        </div>

        {/* Live Theme & Demand Scenario Controls */}
        <div className="flex shrink-0 flex-col gap-2.5 xl:items-end">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Display & Demand Scenario
          </div>
          {controlBar}
          <p className="text-xs text-slate-500 dark:text-slate-400 xl:text-right">
            {activeScenario.description}
          </p>
        </div>
      </div>
    </header>
  );
}

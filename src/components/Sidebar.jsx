import React from 'react';
import {
  LayoutDashboard,
  PackageSearch,
  TrendingDown,
  ArrowLeftRight,
  ShoppingCart,
  FileBarChart2,
  Settings,
  Activity,
  Sparkles,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'inventory', label: 'Inventory', icon: PackageSearch },
  { id: 'predictions', label: 'Predictions', icon: TrendingDown },
  { id: 'redistribution', label: 'Redistribution', icon: ArrowLeftRight },
  { id: 'procurement', label: 'Procurement', icon: ShoppingCart },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  atRiskCount,
  suggestedCount,
  mobileOpen,
  onCloseMobile,
}) {
  const content = (
    <aside className="flex h-full w-68 flex-col justify-between border-r border-slate-200 bg-white px-5 py-6 select-none dark:border-cyan-500/15 dark:bg-[#071024] transition-colors duration-200">
      <div>
        {/* Brand */}
        <div className="mb-8 flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 ring-1 ring-sky-200 shadow-xs dark:bg-gradient-to-br dark:from-cyan-400/20 dark:via-sky-500/20 dark:to-indigo-500/25 dark:ring-cyan-400/35 dark:shadow-lg dark:shadow-cyan-950/50">
              <Activity className="h-5 w-5 text-sky-600 dark:text-cyan-300" />
              <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:bg-emerald-400 dark:ring-[#071024]" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                Project MedSupply
              </div>
              <div className="text-xs font-medium tracking-wide text-sky-700 dark:text-cyan-300/85">
                Predict • Plan • Prevent
              </div>
            </div>
          </div>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white lg:hidden"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <div className="mb-2.5 px-2.5 text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
          Clinical Modules
        </div>
        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badge =
              item.id === 'predictions' && atRiskCount > 0
                ? { value: atRiskCount, tone: 'rose' }
                : item.id === 'redistribution' && suggestedCount > 0
                  ? { value: suggestedCount, tone: 'cyan' }
                  : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  if (onCloseMobile) onCloseMobile();
                }}
                className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-sky-50 text-sky-900 ring-1 ring-sky-200 shadow-xs dark:bg-gradient-to-r dark:from-cyan-500/18 dark:via-sky-500/12 dark:to-transparent dark:text-cyan-200 dark:ring-cyan-400/30 dark:shadow-sm dark:shadow-cyan-950/40'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/45 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 transition-colors ${
                      isActive
                        ? 'text-sky-600 dark:text-cyan-300'
                        : 'text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-300'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-xs font-semibold ${
                      badge.tone === 'rose'
                        ? 'bg-rose-100 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/30'
                        : 'bg-sky-100 text-sky-700 ring-1 ring-sky-200 dark:bg-cyan-500/20 dark:text-cyan-300 dark:ring-cyan-500/30'
                    }`}
                  >
                    {badge.value}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Tagline Card */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-xs dark:border-cyan-400/20 dark:bg-gradient-to-br dark:from-[#0c1b3a] dark:via-[#0a1630] dark:to-[#081226] dark:shadow-inner">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-cyan-300">
          <Sparkles className="h-3.5 w-3.5" />
          <span>AI Dispatch Active</span>
        </div>
        <p className="text-sm font-semibold leading-snug text-slate-900 dark:text-white">
          Smarter Supply. Healthier Tomorrow.
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          Real-time FEFO expiry checks and last-mile stockout prevention across 5 regional clinics.
        </p>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden lg:block lg:shrink-0">{content}</div>

      {/* Mobile overlay drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs dark:bg-black/70"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}

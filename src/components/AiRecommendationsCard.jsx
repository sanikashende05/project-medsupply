import React, { useState } from 'react';
import {
  Sparkles,
  Info,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  CheckCircle2,
  Eye,
  ClipboardCheck,
} from 'lucide-react';

export default function AiRecommendationsCard({
  plans,
  selectedPlanId,
  onTakeAction,
  onViewPlan,
  onReviewMedicine,
  maxItems = 3,
  onViewAll,
}) {
  const [expandedId, setExpandedId] = useState(null);

  const visiblePlans = plans.slice(0, maxItems);

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-cyan-500/15 dark:bg-[#0b152d]/90 dark:shadow-lg dark:shadow-black/25 transition-colors">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-sky-600 dark:text-cyan-300" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                AI Recommendations
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Ranked by urgency, FEFO waste risk, and donor safety buffer
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200">
              {plans.length} active
            </span>
            {onViewAll && plans.length > visiblePlans.length && (
              <button
                type="button"
                onClick={onViewAll}
                className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 dark:border-cyan-400/30 dark:bg-cyan-500/10 dark:text-cyan-200 dark:hover:bg-cyan-500/20 transition-colors"
              >
                <span>View All Recommendations</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {visiblePlans.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center dark:border-emerald-500/25 dark:bg-emerald-500/10">
            <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
            <div className="mt-2 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              Network Balanced
            </div>
            <p className="mt-1 text-xs text-emerald-800 dark:text-slate-300">
              No urgent redistribution gaps remain under the current demand scenario.
            </p>
          </div>
        ) : (
          <div className={`mt-4 grid grid-cols-1 gap-4 ${visiblePlans.length > 1 ? 'lg:grid-cols-2' : ''}`}>
            {visiblePlans.map((plan) => {
              const isExpanded = expandedId === plan.id;
              const isSelected = selectedPlanId === plan.id;
              const isHighPriority = plan.score.totalScore >= 75;

              return (
                <div
                  key={plan.id}
                  className={`rounded-xl border p-3.5 transition-all ${
                    isSelected
                      ? 'border-sky-400 bg-sky-50/60 dark:border-cyan-400/50 dark:bg-[#102044]'
                      : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-[#071024]/90 dark:hover:border-slate-700'
                  }`}
                >
                  {/* Title + Score + Collapsible Explain Score */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold ${
                            isHighPriority
                              ? 'bg-rose-100 text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/35'
                              : 'bg-amber-100 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/35'
                          }`}
                        >
                          Priority {plan.score.totalScore}
                        </span>
                        <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {plan.medicineCode}
                        </span>
                      </div>

                      <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                        <span className="font-semibold text-sky-700 dark:text-cyan-300">
                          Move {plan.transfer.transferQty} {plan.unitLabel}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="font-medium text-emerald-700 dark:text-emerald-300">
                          {plan.donorFacilityName}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                        <span className="font-medium text-rose-700 dark:text-rose-300">
                          {plan.receiverFacilityName}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : plan.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-sky-700 hover:border-sky-300 hover:bg-sky-50 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-cyan-300 dark:hover:border-cyan-400/40 dark:hover:text-cyan-200 transition-colors"
                    >
                      <Info className="h-3.5 w-3.5" />
                      <span>Explain Score</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Collapsible Explain Score Math Breakdown */}
                  {isExpanded && (
                    <div className="mt-3 space-y-2 rounded-lg border border-sky-200 bg-white p-3 text-xs dark:border-cyan-500/20 dark:bg-[#060d1f]">
                      <div className="grid grid-cols-3 gap-2 font-mono">
                        <div className="rounded-md bg-rose-50 px-2.5 py-1.5 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200">
                          <div className="text-[10px] font-semibold text-rose-700 dark:text-rose-300/80">
                            URGENCY (50%)
                          </div>
                          <div className="text-sm font-bold">{plan.score.urgencyScore}/100</div>
                        </div>
                        <div className="rounded-md bg-amber-50 px-2.5 py-1.5 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                          <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-300/80">
                            EXPIRY (30%)
                          </div>
                          <div className="text-sm font-bold">{plan.score.expiryRiskScore}/100</div>
                        </div>
                        <div className="rounded-md bg-emerald-50 px-2.5 py-1.5 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
                          <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300/80">
                            BUFFER (20%)
                          </div>
                          <div className="text-sm font-bold">{plan.score.bufferScore}/100</div>
                        </div>
                      </div>
                      <ul className="space-y-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        <li>• {plan.score.explanation.urgencyMath}</li>
                        <li>• {plan.score.explanation.expiryMath}</li>
                        <li>• {plan.score.explanation.bufferMath}</li>
                      </ul>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onTakeAction(plan)}
                      className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 transition-colors"
                    >
                      <span>Take Action</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onViewPlan(plan)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-sky-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-cyan-400/40 dark:hover:text-white transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-300" />
                      <span>View Plan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onReviewMedicine(plan)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-amber-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-amber-400/40 dark:hover:text-white transition-colors"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
                      <span>Review</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import {
  ArrowRight,
  Truck,
  CheckCircle2,
  ShieldCheck,
  History,
  Snowflake,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export default function RedistributionPlanCard({
  plans,
  selectedPlanId,
  onSelectPlan,
  onApproveTransfer,
  transferLog,
}) {
  const [showDetails, setShowDetails] = useState(false);

  const activePlan =
    plans.find((p) => p.id === selectedPlanId) || plans[0] || null;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-cyan-500/15 dark:bg-[#0b152d]/90 dark:shadow-lg dark:shadow-black/25 transition-colors">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Smart Redistribution Plan
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Safe FEFO dispatch preserving donor clinic reserves
            </p>
          </div>
          {plans.length > 1 && (
            <select
              value={activePlan?.id || ''}
              onChange={(e) => onSelectPlan(e.target.value)}
              aria-label="Select redistribution plan"
              className="max-w-[165px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-sky-400 focus:outline-none dark:border-slate-700 dark:bg-[#071024] dark:text-slate-200 dark:focus:border-cyan-400"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.medicineCode}: {p.donorFacilityName} → {p.receiverFacilityName}
                </option>
              ))}
            </select>
          )}
        </div>

        {activePlan ? (
          <div className="mt-4 rounded-xl border border-sky-200 bg-slate-50/90 p-4 dark:border-cyan-500/25 dark:bg-gradient-to-br dark:from-[#0b1936] dark:to-[#071024]">
            {/* Medicine Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {activePlan.medicineName}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {activePlan.distanceKm} km transit (~{activePlan.etaHours}h ETA) • Expires in{' '}
                  {activePlan.donorExpiryDays} days
                </div>
              </div>
              {activePlan.coldChainRequired && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800 ring-1 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/30">
                  <Snowflake className="h-3 w-3" />
                  Cold-Chain
                </span>
              )}
            </div>

            {/* Visual Donor -> Receiver Transfer Flow */}
            <div className="mt-4 grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
              <div className="rounded-xl border border-emerald-200 bg-white p-3 shadow-xs dark:border-emerald-500/30 dark:bg-emerald-500/10">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Donor Facility
                </div>
                <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                  {activePlan.donorFacilityName}
                </div>
                <div className="mt-1.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                  {activePlan.donorStockBefore} →{' '}
                  <span className="font-bold text-emerald-700 dark:text-emerald-300">
                    {activePlan.donorStockBefore - activePlan.transfer.transferQty}{' '}
                    {activePlan.unitLabel}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Keeps ~{activePlan.transfer.donorDaysAfter} days cover
                </div>
              </div>

              <div className="flex flex-col items-center justify-center px-1">
                <div className="rounded-full bg-sky-100 px-3 py-1 font-mono text-xs font-bold text-sky-900 ring-1 ring-sky-200 dark:bg-cyan-500/20 dark:text-cyan-200 dark:ring-cyan-400/40">
                  {activePlan.transfer.transferQty} {activePlan.unitLabel}
                </div>
                <ArrowRight className="mt-1.5 hidden h-4 w-4 text-sky-600 dark:text-cyan-400 sm:block" />
              </div>

              <div className="rounded-xl border border-rose-200 bg-white p-3 shadow-xs dark:border-rose-500/30 dark:bg-rose-500/10">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  Receiver Facility
                </div>
                <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                  {activePlan.receiverFacilityName}
                </div>
                <div className="mt-1.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                  {activePlan.receiverStockBefore} →{' '}
                  <span className="font-bold text-sky-700 dark:text-cyan-300">
                    {activePlan.receiverStockBefore + activePlan.transfer.transferQty}{' '}
                    {activePlan.unitLabel}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  ~{activePlan.transfer.receiverDaysBefore}d →{' '}
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                    ~{activePlan.transfer.receiverDaysAfter} days left
                  </span>
                </div>
              </div>
            </div>

            {/* Collapsible Explain Score & Safety Details */}
            <div className="mt-3.5">
              <button
                type="button"
                onClick={() => setShowDetails((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 dark:text-cyan-300 dark:hover:text-cyan-200"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Explain Score / View Details</span>
                {showDetails ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              {showDetails && (
                <div className="mt-2.5 space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-[#060d1f]">
                  {/* Weighted Score Breakdown */}
                  <div className="grid grid-cols-3 gap-2 font-mono">
                    <div className="rounded-md bg-rose-50 px-2.5 py-1.5 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200">
                      <div className="text-[10px] font-semibold text-rose-700 dark:text-rose-300/80">
                        URGENCY (50%)
                      </div>
                      <div className="text-sm font-bold">{activePlan.score.urgencyScore}/100</div>
                    </div>
                    <div className="rounded-md bg-amber-50 px-2.5 py-1.5 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                      <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-300/80">
                        EXPIRY (30%)
                      </div>
                      <div className="text-sm font-bold">{activePlan.score.expiryRiskScore}/100</div>
                    </div>
                    <div className="rounded-md bg-emerald-50 px-2.5 py-1.5 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
                      <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300/80">
                        BUFFER (20%)
                      </div>
                      <div className="text-sm font-bold">{activePlan.score.bufferScore}/100</div>
                    </div>
                  </div>

                  {/* Transparent Explanations */}
                  <ul className="space-y-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <li>• {activePlan.score.explanation.urgencyMath}</li>
                    <li>• {activePlan.score.explanation.expiryMath}</li>
                    <li>• {activePlan.score.explanation.bufferMath}</li>
                  </ul>

                  {/* Batch, Expiry & Cold-Chain Guardrail Metadata */}
                  <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800 sm:grid-cols-2">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Donor Batch: </span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {activePlan.donorBatchCode} (exp {activePlan.donorExpiryDays}d)
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Receiver Batch: </span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {activePlan.receiverBatchCode} (exp {activePlan.receiverExpiryDays}d)
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Safety Floor: </span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {activePlan.transfer.donorSafetyBufferUnits} {activePlan.unitLabel} (Protected)
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">FEFO Saved: </span>
                      <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                        {activePlan.transfer.fefoUnitsSaved} {activePlan.unitLabel}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-500 dark:text-slate-400">Storage Check: </span>
                      <span className="font-semibold text-sky-700 dark:text-cyan-300">
                        {activePlan.coldChainStatus}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Approve CTA */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3.5 dark:border-slate-800/90">
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Prevents{' '}
                <strong className="text-amber-700 dark:text-amber-300">
                  {activePlan.transfer.fefoUnitsSaved} {activePlan.unitLabel}
                </strong>{' '}
                FEFO waste
              </div>

              <button
                type="button"
                onClick={() => onApproveTransfer(activePlan)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 dark:bg-gradient-to-r dark:from-emerald-400 dark:to-cyan-400 dark:text-slate-950 dark:shadow-emerald-950/50 dark:hover:from-emerald-300 dark:hover:to-cyan-300 transition-all active:scale-98"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Approve Transfer</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center dark:border-emerald-500/25 dark:bg-emerald-500/10">
            <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600 dark:text-emerald-400" />
            <div className="mt-2 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              All Recommended Transfers Executed
            </div>
            <p className="mt-1 text-xs text-emerald-800 dark:text-slate-300">
              Switch to Outbreak / Monsoon Surge (1.45x) or Reset to test additional demand scenarios.
            </p>
          </div>
        )}
      </div>

      {/* Live Transfer Log */}
      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#071024]/80">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <History className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400" />
            Live Dispatch Log
          </span>
          <span className="font-mono text-slate-500">{transferLog.length} logged</span>
        </div>
        {transferLog.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No transfers dispatched yet. Click &ldquo;Approve Transfer&rdquo; to update both clinics live.
          </p>
        ) : (
          <div className="max-h-24 space-y-1.5 overflow-y-auto pr-1">
            {transferLog.map((entry) => (
              <div
                key={entry.logId}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-900/70"
              >
                <span className="truncate text-slate-700 dark:text-slate-200">
                  <strong className="text-sky-700 dark:text-cyan-300">
                    {entry.qty} {entry.unitLabel}
                  </strong>{' '}
                  {entry.medicineCode}: {entry.donorFacilityName} → {entry.receiverFacilityName}
                </span>
                <span className="ml-2 shrink-0 font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                  {entry.timestamp}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

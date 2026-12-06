import React from 'react';
import {
  X,
  ArrowRight,
  ShieldCheck,
  Snowflake,
  CheckCircle2,
  ClipboardCheck,
} from 'lucide-react';
import { getInventoryStatus } from '../utils/supplyEngine';

export default function PlanModal({
  modalState,
  onClose,
  onApproveTransfer,
  inventoryLots,
  facilities,
  medicines,
  demandMultiplier,
  settings,
}) {
  if (!modalState) return null;

  const { mode, plan } = modalState;
  const facilityMap = Object.fromEntries(facilities.map((f) => [f.id, f]));
  const medicine = medicines.find((m) => m.id === plan.medicineId);

  const matchingLots = inventoryLots
    .filter((l) => l.medicineId === plan.medicineId)
    .map((lot) => ({
      ...lot,
      facilityName: facilityMap[lot.facilityId]?.name || lot.facilityId,
      status: getInventoryStatus(
        lot.stock,
        lot.baseDailyBurnRate,
        lot.daysUntilExpiry,
        demandMultiplier,
        settings
      ),
    }))
    .sort((a, b) => a.status.daysLeft - b.status.daysLeft);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs dark:bg-black/75">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-cyan-500/30 dark:bg-[#0b152d]">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-cyan-300">
              {mode === 'review' ? (
                <>
                  <ClipboardCheck className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                  <span>Clinical Stock & FEFO Audit Review</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
                  <span>Detailed Redistribution Dispatch Plan</span>
                </>
              )}
            </div>
            <h3 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">
              {medicine?.name || plan.medicineName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {mode === 'plan' ? (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                <div className="text-xs font-semibold uppercase text-emerald-700 dark:text-emerald-300">
                  Donor Facility
                </div>
                <div className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                  {facilityMap[plan.donorFacilityId]?.name || plan.donorFacilityName}
                </div>
                <div className="mt-2.5 space-y-1 font-mono text-xs text-slate-700 dark:text-slate-300">
                  <div>
                    Batch: <span className="font-semibold">{plan.donorBatchCode}</span> (exp{' '}
                    {plan.donorExpiryDays}d)
                  </div>
                  <div>
                    Stock: {plan.donorStockBefore} →{' '}
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">
                      {plan.donorStockBefore - plan.transfer.transferQty} {plan.unitLabel}
                    </span>
                  </div>
                  <div>
                    Cover: ~{plan.transfer.donorDaysBefore}d →{' '}
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">
                      ~{plan.transfer.donorDaysAfter} days
                    </span>
                  </div>
                  <div>
                    Safety Floor: {plan.transfer.donorSafetyBufferUnits} {plan.unitLabel}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-500/30 dark:bg-rose-500/10">
                <div className="text-xs font-semibold uppercase text-rose-700 dark:text-rose-300">
                  Receiver Facility
                </div>
                <div className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                  {facilityMap[plan.receiverFacilityId]?.name || plan.receiverFacilityName}
                </div>
                <div className="mt-2.5 space-y-1 font-mono text-xs text-slate-700 dark:text-slate-300">
                  <div>
                    Batch: <span className="font-semibold">{plan.receiverBatchCode}</span> (exp{' '}
                    {plan.receiverExpiryDays}d)
                  </div>
                  <div>
                    Stock: {plan.receiverStockBefore} →{' '}
                    <span className="font-bold text-sky-700 dark:text-cyan-300">
                      {plan.receiverStockBefore + plan.transfer.transferQty} {plan.unitLabel}
                    </span>
                  </div>
                  <div>
                    Cover: ~{plan.transfer.receiverDaysBefore}d →{' '}
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">
                      ~{plan.transfer.receiverDaysAfter} days
                    </span>
                  </div>
                  <div>Target Horizon: {settings?.receiverTargetDays ?? 14} days</div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#071024] dark:text-slate-300">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm">
                  Transfer Quantity:{' '}
                  <strong className="font-mono text-sky-700 dark:text-cyan-300">
                    {plan.transfer.transferQty} {plan.unitLabel}
                  </strong>{' '}
                  (from Batch {plan.donorBatchCode})
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    plan.coldChainRequired
                      ? 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300'
                      : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {plan.coldChainRequired && <Snowflake className="h-3.5 w-3.5" />}
                  {plan.coldChainStatus}
                </span>
              </div>
              <div className="mt-2.5 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                <div>• {plan.score.explanation.urgencyMath}</div>
                <div>• {plan.score.explanation.expiryMath}</div>
                <div>• {plan.score.explanation.bufferMath}</div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:text-white"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onApproveTransfer(plan);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 dark:bg-gradient-to-r dark:from-emerald-400 dark:to-cyan-400 dark:text-slate-950 dark:hover:from-emerald-300 dark:hover:to-cyan-300"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  Approve & Dispatch {plan.transfer.transferQty} {plan.unitLabel}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Cross-facility stock & expiry audit for{' '}
              <strong className="text-slate-900 dark:text-white">{medicine?.name}</strong> at{' '}
              <span className="font-mono font-semibold text-sky-700 dark:text-cyan-300">
                {demandMultiplier}x
              </span>{' '}
              demand:
            </p>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#071024]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500 dark:border-slate-800 dark:bg-[#091530] dark:text-slate-400">
                  <tr>
                    <th className="px-3.5 py-2.5">Facility</th>
                    <th className="px-2.5 py-2.5 text-right">Stock</th>
                    <th className="px-2.5 py-2.5 text-right">Expiry</th>
                    <th className="px-2.5 py-2.5 text-right">Days Left</th>
                    <th className="px-3.5 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {matchingLots.map((lot) => (
                    <tr key={lot.id}>
                      <td className="px-3.5 py-2.5 text-slate-800 dark:text-slate-200">
                        <div className="font-medium">{lot.facilityName}</div>
                        <div className="text-[11px] text-slate-500">{lot.batchCode}</div>
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-white">
                        {lot.stock} {medicine?.unit || 'units'}
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-mono text-slate-600 dark:text-slate-300">
                        {lot.daysUntilExpiry}d
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-slate-200">
                        ~{lot.status.daysLeft}d
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            lot.status.tone === 'critical'
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                              : lot.status.tone === 'warning'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                          }`}
                        >
                          {lot.status.label}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <span>Recommended:</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                  {plan.donorFacilityName}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
                <span className="font-semibold text-rose-700 dark:text-rose-300">
                  {plan.receiverFacilityName}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:text-white"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import React from 'react';
import {
  PackageSearch,
  ShoppingCart,
  FileBarChart2,
  Settings,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Sliders,
} from 'lucide-react';
import ForecastChartCard from './ForecastChartCard';
import FacilityNetworkCard from './FacilityNetworkCard';
import AiRecommendationsCard from './AiRecommendationsCard';
import RedistributionPlanCard from './RedistributionPlanCard';
import ExpectedImpactCard from './ExpectedImpactCard';
import {
  calculateEffectiveBurnRate,
  generateProcurementOrders,
  getInventoryStatus,
} from '../utils/supplyEngine';

export default function SecondaryViews({
  activeTab,
  theme,
  inventoryLots,
  medicines,
  facilities,
  demandMultiplier,
  settings,
  onUpdateSettings,
  forecast,
  facilitySummaries,
  plans,
  selectedPlanId,
  onSelectPlan,
  onApproveTransfer,
  transferLog,
  procurementLog = [],
  onPlacePurchaseOrder,
  impact,
  onTakeAction,
  onViewPlan,
  onReviewMedicine,
}) {
  const medicineMap = Object.fromEntries(medicines.map((m) => [m.id, m]));
  const facilityMap = Object.fromEntries(facilities.map((f) => [f.id, f]));

  if (activeTab === 'inventory') {
    const allRows = inventoryLots
      .map((lot) => {
        const med = medicineMap[lot.medicineId];
        const fac = facilityMap[lot.facilityId];
        const status = getInventoryStatus(
          lot.stock,
          lot.baseDailyBurnRate,
          lot.daysUntilExpiry,
          demandMultiplier,
          settings
        );
        const effBurn = calculateEffectiveBurnRate(lot.baseDailyBurnRate, demandMultiplier);
        return { ...lot, med, fac, status, effBurn };
      })
      .sort((a, b) => a.status.daysLeft - b.status.daysLeft);

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-cyan-500/15 dark:bg-[#0b152d]/90 dark:shadow-lg dark:shadow-black/25">
          <div className="flex items-center gap-2">
            <PackageSearch className="h-5 w-5 text-sky-600 dark:text-cyan-300" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Full Network Inventory & FEFO Lot Ledger
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            All {allRows.length} active batch lots across 5 facilities calculated at {demandMultiplier}x demand.
          </p>

          <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#071024]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-[#091530] dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Medicine</th>
                  <th className="px-3.5 py-3.5">Facility</th>
                  <th className="px-3.5 py-3.5">Batch</th>
                  <th className="px-3.5 py-3.5 text-right">Current Stock</th>
                  <th className="px-3.5 py-3.5 text-right">Daily Burn</th>
                  <th className="px-3.5 py-3.5">Earliest Expiry</th>
                  <th className="px-3.5 py-3.5 text-right">Days Left</th>
                  <th className="px-3.5 py-3.5 text-right">FEFO Risk Units</th>
                  <th className="px-4 py-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {allRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/35">
                    <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">
                      {row.med?.name}
                    </td>
                    <td className="px-3.5 py-3 text-slate-700 dark:text-slate-300">
                      {row.fac?.shortName}
                    </td>
                    <td className="px-3.5 py-3 font-mono text-slate-500 dark:text-slate-400">
                      {row.batchCode}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                      {row.stock} {row.med?.unit}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono text-slate-600 dark:text-slate-300">
                      {row.effBurn}/day
                    </td>
                    <td className="px-3.5 py-3 font-mono text-slate-700 dark:text-slate-300">
                      {row.earliestExpiry} (exp {row.daysUntilExpiry}d)
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                      ~{row.status.daysLeft}d stock
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono font-semibold text-amber-700 dark:text-amber-300">
                      {row.status.fefo.unitsAtWasteRisk} {row.med?.unit}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          row.status.tone === 'critical'
                            ? 'bg-rose-100 text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-0'
                            : row.status.tone === 'warning'
                              ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-0'
                              : 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-0'
                        }`}
                      >
                        {row.status.label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'predictions') {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ForecastChartCard
          forecast={forecast}
          demandMultiplier={demandMultiplier}
          theme={theme}
        />
        <AiRecommendationsCard
          plans={plans}
          selectedPlanId={selectedPlanId}
          onTakeAction={onTakeAction}
          onViewPlan={onViewPlan}
          onReviewMedicine={onReviewMedicine}
          maxItems={10}
        />
      </div>
    );
  }

  if (activeTab === 'redistribution') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <FacilityNetworkCard
            facilities={facilitySummaries}
            medicines={medicines}
            plans={plans}
            onSelectPlan={onSelectPlan}
            theme={theme}
          />
          <RedistributionPlanCard
            plans={plans}
            selectedPlanId={selectedPlanId}
            onSelectPlan={onSelectPlan}
            onApproveTransfer={onApproveTransfer}
            transferLog={transferLog}
          />
        </div>
        <AiRecommendationsCard
          plans={plans}
          selectedPlanId={selectedPlanId}
          onTakeAction={onTakeAction}
          onViewPlan={onViewPlan}
          onReviewMedicine={onReviewMedicine}
          maxItems={10}
        />
      </div>
    );
  }

  if (activeTab === 'procurement') {
    const procurementOrders = generateProcurementOrders(
      inventoryLots,
      medicines,
      demandMultiplier,
      settings
    );

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-cyan-500/15 dark:bg-[#0b152d]/90 dark:shadow-lg dark:shadow-black/25">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-sky-600 dark:text-cyan-300" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  External Vendor Procurement & Replenishment
                </h2>
              </div>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                External supplier orders based on aggregate network stock, vendor lead times, and {demandMultiplier}x demand (separate from internal clinic redistribution).
              </p>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 font-mono text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              {procurementLog.length} PO(s) placed
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {procurementOrders.map((order) => {
              const med = order.medicine;
              const alreadyOrdered = procurementLog.some((po) => po.medicineId === med.id);
              const isImmediate = order.urgency === 'Immediate PO';
              const isPlanned = order.urgency === 'Planned Replenishment';

              return (
                <div
                  key={med.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-[#071024]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {med.name}
                      </div>
                      <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Supplier: <strong className="text-slate-800 dark:text-slate-200">{order.supplierName}</strong> • Lead Time:{' '}
                        <span className="font-mono font-semibold">{order.leadTimeDays} days</span>
                      </div>
                      <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Network Stock:{' '}
                        <span className="font-mono font-semibold text-slate-900 dark:text-slate-200">
                          {order.totalStock} {med.unit}
                        </span>{' '}
                        • Burn:{' '}
                        <span className="font-mono text-slate-700 dark:text-slate-200">
                          {order.effectiveNetworkBurn}/day
                        </span>{' '}
                        (~{order.networkDaysLeft}d cover vs {order.reorderPointDays}d reorder point)
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        isImmediate
                          ? 'bg-rose-100 text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-0'
                          : isPlanned
                            ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-0'
                            : 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-0'
                      }`}
                    >
                      {order.urgency}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                    {order.recommendedOrderQty > 0 ? (
                      <>
                        <div className="font-mono text-xs text-slate-700 dark:text-slate-300">
                          Order <strong className="text-slate-900 dark:text-white">{order.recommendedOrderQty} {med.unit}</strong> • Est. ${order.estimatedCostUsd.toLocaleString()}
                        </div>
                        <button
                          type="button"
                          disabled={alreadyOrdered}
                          onClick={() => onPlacePurchaseOrder && onPlacePurchaseOrder(order)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            alreadyOrdered
                              ? 'cursor-default bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : isImmediate
                                ? 'bg-rose-600 text-white hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400'
                                : 'bg-sky-600 text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400'
                          }`}
                        >
                          {alreadyOrdered ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>PO Submitted</span>
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="h-3.5 w-3.5" />
                              <span>Place Vendor PO</span>
                            </>
                          )}
                        </button>
                      </>
                    ) : (
                      <div className="flex w-full items-center justify-between text-xs text-emerald-700 dark:text-emerald-300">
                        <span>Network reserve exceeds {order.targetCoverDays}-day replenishment target.</span>
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          No PO Needed
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {procurementLog.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-cyan-500/15 dark:bg-[#0b152d]/90">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Submitted External Purchase Orders
            </h3>
            <div className="mt-3 space-y-2">
              {procurementLog.map((po) => (
                <div
                  key={po.poNumber}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-[#071024]"
                >
                  <div>
                    <span className="font-mono font-bold text-sky-700 dark:text-cyan-300">{po.poNumber}</span>
                    <span className="mx-2 text-slate-400">•</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {po.qty} {po.unit} {po.medicineName}
                    </span>
                    <span className="ml-2 text-slate-500 dark:text-slate-400">
                      ({po.supplierName}, {po.leadTimeDays}d ETA)
                    </span>
                  </div>
                  <div className="font-mono text-emerald-700 dark:text-emerald-300">
                    ${po.estimatedCostUsd.toLocaleString()} • {po.timestamp}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'reports') {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ExpectedImpactCard impact={impact} demandMultiplier={demandMultiplier} />
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-cyan-500/15 dark:bg-[#0b152d]/90 dark:shadow-lg dark:shadow-black/25">
          <div className="flex items-center gap-2">
            <FileBarChart2 className="h-5 w-5 text-sky-600 dark:text-cyan-300" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Session Dispatch & FEFO Audit Report
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Immutable log of approved inter-facility transfers and expiry waste prevented.
          </p>

          <div className="mt-5 space-y-2.5">
            {transferLog.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#071024] dark:text-slate-400">
                No transfers approved yet in this session. Approve transfers from the Dashboard or Redistribution tab to populate the audit report.
              </div>
            ) : (
              transferLog.map((t) => (
                <div
                  key={t.logId}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-[#071024]"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {t.medicineName} — {t.qty} {t.unitLabel}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-medium text-emerald-700 dark:text-emerald-300">
                        {t.donorFacilityName}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                      <span className="font-medium text-rose-700 dark:text-rose-300">
                        {t.receiverFacilityName}
                      </span>
                      <span>• Saved {t.fefoUnitsSaved} {t.unitLabel} FEFO waste</span>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-medium text-sky-700 dark:text-cyan-300">
                    {t.timestamp}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  // Settings tab
  return (
    <div className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-cyan-500/15 dark:bg-[#0b152d]/90 dark:shadow-lg dark:shadow-black/25">
      <div className="flex items-center gap-2">
        <Settings className="h-5 w-5 text-sky-600 dark:text-cyan-300" />
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Supply Engine Thresholds & Guardrails
        </h2>
      </div>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Adjust the live parameters passed into{' '}
        <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sky-700 dark:bg-slate-800 dark:text-cyan-300">
          src/utils/supplyEngine.js
        </code>
        .
      </p>

      <div className="mt-6 space-y-4">
        {[
          {
            key: 'criticalThresholdDays',
            label: 'Critical Stockout Window (Days)',
            min: 3,
            max: 14,
            value: settings.criticalThresholdDays,
          },
          {
            key: 'donorSafetyDays',
            label: 'Donor Minimum Safety Buffer (Days)',
            min: 5,
            max: 21,
            value: settings.donorSafetyDays,
          },
          {
            key: 'receiverTargetDays',
            label: 'Receiver Post-Transfer Target Cover (Days)',
            min: 7,
            max: 28,
            value: settings.receiverTargetDays,
          },
          {
            key: 'expiryWindowDays',
            label: 'FEFO Expiring Soon Alert Window (Days)',
            min: 14,
            max: 60,
            value: settings.expiryWindowDays,
          },
        ].map((ctrl) => (
          <div
            key={ctrl.key}
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#071024]"
          >
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                <Sliders className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
                {ctrl.label}
              </span>
              <span className="font-mono font-bold text-sky-700 dark:text-cyan-300">
                {ctrl.value} days
              </span>
            </div>
            <input
              type="range"
              min={ctrl.min}
              max={ctrl.max}
              value={ctrl.value}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  [ctrl.key]: Number(e.target.value),
                })
              }
              className="mt-3 w-full accent-sky-600 dark:accent-cyan-400"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

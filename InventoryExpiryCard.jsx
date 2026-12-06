import React, { useState } from 'react';
import { ClipboardList, Filter, ArrowRight } from 'lucide-react';
import { getInventoryStatus } from '../utils/supplyEngine';

export default function InventoryExpiryCard({
  inventoryLots,
  medicines,
  facilities,
  demandMultiplier,
  settings,
  highlightedMedicineId,
  onSelectFacility,
  previewMode = false,
  onViewFullInventory,
}) {
  const [statusFilter, setStatusFilter] = useState('ALL');

  const medicineMap = Object.fromEntries(medicines.map((m) => [m.id, m]));
  const facilityMap = Object.fromEntries(facilities.map((f) => [f.id, f]));

  const rows = inventoryLots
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

      return {
        ...lot,
        medicineName: med?.name || lot.medicineId,
        medicineCode: med?.code || lot.medicineId,
        unit: med?.unit || 'units',
        facilityShort: fac?.shortName || lot.facilityId,
        status,
      };
    })
    .filter((row) => {
      if (statusFilter === 'ALL') return true;
      return row.status.label === statusFilter;
    })
    .sort((a, b) => {
      const priority = { Critical: 0, 'Expiring Risk': 1, Healthy: 2 };
      if (priority[a.status.label] !== priority[b.status.label]) {
        return priority[a.status.label] - priority[b.status.label];
      }
      return a.status.daysLeft - b.status.daysLeft;
    });

  const badgeStyle = (tone) => {
    if (tone === 'critical') {
      return 'bg-rose-100 text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/40';
    }
    if (tone === 'warning') {
      return 'bg-amber-100 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/40';
    }
    return 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-500/40';
  };

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-cyan-500/15 dark:bg-[#0b152d]/90 dark:shadow-lg dark:shadow-black/25 transition-colors">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-amber-600 dark:text-amber-300" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {previewMode ? 'Top At-Risk & Expiring Medicines' : 'Inventory & Expiry Analysis'}
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {previewMode
              ? 'Highest-priority batches requiring clinical attention'
              : 'FEFO batch tracking & demand-adjusted days left'}
          </p>
        </div>

        {previewMode && onViewFullInventory ? (
          <button
            type="button"
            onClick={onViewFullInventory}
            className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 dark:border-cyan-400/30 dark:bg-cyan-500/10 dark:text-cyan-200 dark:hover:bg-cyan-500/20 transition-colors"
          >
            <span>Full Inventory</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : (
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs dark:border-slate-800 dark:bg-[#071024]">
            <Filter className="ml-1.5 h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
            {['ALL', 'Critical', 'Expiring Risk', 'Healthy'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                  statusFilter === tab
                    ? 'bg-white text-sky-800 shadow-xs dark:bg-cyan-500/20 dark:text-cyan-200'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab === 'ALL' ? 'All' : tab}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#071024]/70">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-[#091530] dark:text-slate-400">
            <tr className="border-b border-slate-200 dark:border-slate-800">
              <th className="px-3.5 py-3">Medicine</th>
              <th className="px-2.5 py-3 text-right">Current Stock</th>
              <th className="px-2.5 py-3">Earliest Expiry</th>
              <th className="px-2.5 py-3 text-right">Days Left</th>
              <th className="px-3.5 py-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {rows.slice(0, previewMode ? 4 : 9).map((row) => {
              const isHighlighted = highlightedMedicineId === row.medicineId;
              return (
                <tr
                  key={row.id}
                  onClick={() => onSelectFacility && onSelectFacility(row.facilityId)}
                  className={`cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                    isHighlighted ? 'bg-sky-50/70 dark:bg-cyan-500/10' : ''
                  }`}
                >
                  <td className="px-3.5 py-3">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {row.medicineCode}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {row.facilityShort} • {row.batchCode}
                    </div>
                  </td>
                  <td className="px-2.5 py-3 text-right font-mono text-xs font-semibold text-slate-900 dark:text-white">
                    {row.stock} {row.unit}
                  </td>
                  <td className="px-2.5 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">
                    <div>{row.earliestExpiry}</div>
                    <div className="text-[11px] text-slate-500">
                      expires in {row.daysUntilExpiry}d
                    </div>
                  </td>
                  <td className="px-2.5 py-3 text-right font-mono text-xs font-semibold">
                    <span
                      className={
                        row.status.daysLeft <= (settings?.criticalThresholdDays ?? 7)
                          ? 'text-rose-700 dark:text-rose-300'
                          : 'text-slate-800 dark:text-slate-200'
                      }
                    >
                      ~{row.status.daysLeft}d stock
                    </span>
                  </td>
                  <td className="px-3.5 py-3 text-right">
                    <span
                      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeStyle(
                        row.status.tone
                      )}`}
                    >
                      {row.status.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

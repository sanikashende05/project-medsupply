import React, { useEffect, useMemo, useState } from 'react';
import Sidebar from './components/Sidebar';
import HeaderHero from './components/HeaderHero';
import KpiCards from './components/KpiCards';
import ForecastChartCard from './components/ForecastChartCard';
import FacilityNetworkCard from './components/FacilityNetworkCard';
import AiRecommendationsCard from './components/AiRecommendationsCard';
import InventoryExpiryCard from './components/InventoryExpiryCard';
import RedistributionPlanCard from './components/RedistributionPlanCard';
import ExpectedImpactCard from './components/ExpectedImpactCard';
import PlanModal from './components/PlanModal';
import SecondaryViews from './components/SecondaryViews';
import {
  INITIAL_FACILITIES,
  INITIAL_INVENTORY_LOTS,
  INITIAL_MEDICINES,
} from './data/initialData';
import {
  DEMAND_SCENARIOS,
  calculateDaysOfStockLeft,
  calculateFefoExpiryRisk,
  computeFacilitySummaries,
  computeNetworkImpact,
  generateForecastSeries,
  generateRedistributionPlans,
} from './utils/supplyEngine';

const DEFAULT_SETTINGS = {
  criticalThresholdDays: 7,
  donorSafetyDays: 10,
  receiverTargetDays: 14,
  expiryWindowDays: 30,
};

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('medsupply-theme') || 'dark';
    } catch {
      return 'dark';
    }
  });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scenarioKey, setScenarioKey] = useState('normal');
  const [inventoryLots, setInventoryLots] = useState(INITIAL_INVENTORY_LOTS);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [selectedFacilityId, setSelectedFacilityId] = useState('fac-a');
  const [highlightedMedicineId, setHighlightedMedicineId] = useState(null);
  const [transferLog, setTransferLog] = useState([]);
  const [procurementLog, setProcurementLog] = useState([]);
  const [modalState, setModalState] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('medsupply-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const demandMultiplier = DEMAND_SCENARIOS[scenarioKey].multiplier;

  // Dynamically compute all supply intelligence metrics from current state
  const plans = useMemo(
    () =>
      generateRedistributionPlans(
        inventoryLots,
        INITIAL_FACILITIES,
        INITIAL_MEDICINES,
        demandMultiplier,
        settings
      ),
    [inventoryLots, demandMultiplier, settings]
  );

  const forecast = useMemo(
    () =>
      generateForecastSeries(
        inventoryLots,
        INITIAL_MEDICINES,
        demandMultiplier
      ),
    [inventoryLots, demandMultiplier]
  );

  const facilitySummaries = useMemo(
    () =>
      computeFacilitySummaries(
        INITIAL_FACILITIES,
        inventoryLots,
        demandMultiplier,
        settings
      ),
    [inventoryLots, demandMultiplier, settings]
  );

  const kpis = useMemo(() => {
    const atRiskCount = inventoryLots.filter(
      (lot) =>
        calculateDaysOfStockLeft(lot.stock, lot.baseDailyBurnRate, demandMultiplier) <=
        settings.criticalThresholdDays
    ).length;

    const expiringSoonCount = inventoryLots.filter((lot) => {
      const fefo = calculateFefoExpiryRisk({
        currentStock: lot.stock,
        baseDailyBurnRate: lot.baseDailyBurnRate,
        daysUntilExpiry: lot.daysUntilExpiry,
        demandMultiplier,
        expiryWindowDays: settings.expiryWindowDays,
      });
      return fefo.isExpiringSoon && (fefo.hasWasteExposure || lot.daysUntilExpiry <= 25);
    }).length;

    return {
      totalMedicinesTracked: INITIAL_MEDICINES.length,
      totalLotsCount: inventoryLots.length,
      atRiskCount,
      expiringSoonCount,
      suggestedTransfersCount: plans.length,
    };
  }, [inventoryLots, demandMultiplier, settings, plans.length]);

  const impact = useMemo(
    () =>
      computeNetworkImpact({
        initialLots: INITIAL_INVENTORY_LOTS,
        currentLots: inventoryLots,
        transferLog,
        plans,
        demandMultiplier,
        settings,
      }),
    [inventoryLots, transferLog, plans, demandMultiplier, settings]
  );

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3800);
  };

  // Live transfer approval: enforces safety buffer + cold-chain guardrails, updates stock & FEFO batch info
  const handleApproveTransfer = (plan) => {
    if (!plan || plan.transfer.transferQty <= 0) return;

    if (plan.coldChainRequired && (!plan.donorColdCapable || !plan.receiverColdCapable)) {
      showToast('Transfer blocked: Cold-chain (2–8°C) capability mismatch between facilities.');
      return;
    }

    const donorLot = inventoryLots.find((l) => l.id === plan.donorLotId);
    const qty = plan.transfer.transferQty;

    if (!donorLot || donorLot.stock - qty < plan.transfer.donorSafetyBufferUnits) {
      showToast('Transfer blocked: Would breach donor minimum safety buffer.');
      return;
    }

    setInventoryLots((prevLots) =>
      prevLots.map((lot) => {
        if (lot.id === plan.donorLotId) {
          return { ...lot, stock: Math.max(0, lot.stock - qty) };
        }
        if (lot.id === plan.receiverLotId) {
          const incomingExpiresEarlier =
            donorLot.daysUntilExpiry < lot.daysUntilExpiry;
          return {
            ...lot,
            stock: lot.stock + qty,
            batchCode: incomingExpiresEarlier
              ? `${lot.batchCode} + ${donorLot.batchCode}`
              : lot.batchCode,
            earliestExpiry: incomingExpiresEarlier
              ? donorLot.earliestExpiry
              : lot.earliestExpiry,
            daysUntilExpiry: incomingExpiresEarlier
              ? donorLot.daysUntilExpiry
              : lot.daysUntilExpiry,
          };
        }
        return lot;
      })
    );

    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    setTransferLog((prev) => [
      {
        logId: `${plan.id}-${Date.now()}`,
        medicineCode: plan.medicineCode,
        medicineName: plan.medicineName,
        unitLabel: plan.unitLabel,
        unitCostUsd: plan.unitCostUsd,
        donorFacilityName: plan.donorFacilityName,
        receiverFacilityName: plan.receiverFacilityName,
        donorBatchCode: plan.donorBatchCode,
        qty,
        fefoUnitsSaved: plan.transfer.fefoUnitsSaved,
        timestamp,
      },
      ...prev,
    ]);

    setSelectedFacilityId(plan.receiverFacilityId);
    setHighlightedMedicineId(plan.medicineId);
    setSelectedPlanId(null);

    showToast(
      `Dispatched ${qty} ${plan.unitLabel} of ${plan.medicineCode} (${plan.donorBatchCode}): ${plan.donorFacilityName} → ${plan.receiverFacilityName}`
    );
  };

  // External vendor Purchase Order placement (distinct from internal inter-facility redistribution)
  const handlePlacePurchaseOrder = (order) => {
    if (!order || order.recommendedOrderQty <= 0) return;
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const poNumber = `PO-${Math.floor(100000 + Math.random() * 900000)}`;
    setProcurementLog((prev) => [
      {
        poNumber,
        medicineId: order.medicine.id,
        medicineName: order.medicine.name,
        supplierName: order.supplierName,
        qty: order.recommendedOrderQty,
        unit: order.medicine.unit,
        leadTimeDays: order.leadTimeDays,
        estimatedCostUsd: order.estimatedCostUsd,
        timestamp,
      },
      ...prev,
    ]);
    showToast(
      `Submitted ${poNumber}: ${order.recommendedOrderQty} ${order.medicine.unit} of ${order.medicine.code} to ${order.supplierName} (${order.leadTimeDays}d lead time).`
    );
  };

  const handleResetSimulation = () => {
    setInventoryLots(INITIAL_INVENTORY_LOTS);
    setTransferLog([]);
    setProcurementLog([]);
    setSelectedPlanId(null);
    setHighlightedMedicineId(null);
    showToast('Simulation inventory reset to initial baseline.');
  };

  const handleTakeAction = (plan) => {
    setSelectedPlanId(plan.id);
    setSelectedFacilityId(plan.receiverFacilityId);
    setHighlightedMedicineId(plan.medicineId);
    showToast(
      `Loaded ${plan.medicineCode} plan (${plan.donorFacilityName} → ${plan.receiverFacilityName}) in Smart Redistribution.`
    );
  };

  const handleKpiClick = (kpiId) => {
    if (kpiId === 'inventory' || kpiId === 'expiry') setActiveTab('inventory');
    if (kpiId === 'predictions') setActiveTab('predictions');
    if (kpiId === 'redistribution') setActiveTab('redistribution');
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#060d1f] dark:text-slate-100 transition-colors duration-200">
      {/* Left Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        atRiskCount={kpis.atRiskCount}
        suggestedCount={kpis.suggestedTransfersCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Workspace */}
      <main className="flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-7 lg:px-10">
        <div className="mx-auto max-w-[1520px] space-y-6">
          {/* Top Header: Full Hero Banner on Dashboard, Compact Page Header on other 6 tabs */}
          <HeaderHero
            activeTab={activeTab}
            theme={theme}
            onToggleTheme={toggleTheme}
            scenarioKey={scenarioKey}
            onChangeScenario={setScenarioKey}
            onResetSimulation={handleResetSimulation}
            transfersApprovedCount={transferLog.length}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            kpis={kpis}
          />

          {/* Active Route Content */}
          {activeTab === 'dashboard' ? (
            <>
              {/* 4 KPI Summary Cards */}
              <KpiCards
                totalMedicinesTracked={kpis.totalMedicinesTracked}
                totalLotsCount={kpis.totalLotsCount}
                atRiskCount={kpis.atRiskCount}
                expiringSoonCount={kpis.expiringSoonCount}
                suggestedTransfersCount={kpis.suggestedTransfersCount}
                demandMultiplier={demandMultiplier}
                onCardClick={handleKpiClick}
              />

              {/* Section A (2 Equal Columns): Predictive Stockout Forecast + Smart Redistribution Plan */}
              <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <ForecastChartCard
                  forecast={forecast}
                  demandMultiplier={demandMultiplier}
                  theme={theme}
                />
                <RedistributionPlanCard
                  plans={plans}
                  selectedPlanId={selectedPlanId}
                  onSelectPlan={setSelectedPlanId}
                  onApproveTransfer={handleApproveTransfer}
                  transferLog={transferLog}
                />
              </section>

              {/* Section B (2 Equal Columns): Facility Inventory Overview + Top At-Risk Preview & Expected Impact */}
              <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <FacilityNetworkCard
                  facilities={facilitySummaries}
                  medicines={INITIAL_MEDICINES}
                  plans={plans}
                  selectedFacilityId={selectedFacilityId}
                  onSelectFacility={setSelectedFacilityId}
                  onSelectPlan={(planId) => setSelectedPlanId(planId)}
                  theme={theme}
                />
                <div className="flex flex-col gap-6">
                  <InventoryExpiryCard
                    inventoryLots={inventoryLots}
                    medicines={INITIAL_MEDICINES}
                    facilities={INITIAL_FACILITIES}
                    demandMultiplier={demandMultiplier}
                    settings={settings}
                    highlightedMedicineId={highlightedMedicineId}
                    onSelectFacility={setSelectedFacilityId}
                    previewMode
                    onViewFullInventory={() => setActiveTab('inventory')}
                  />
                  <ExpectedImpactCard
                    impact={impact}
                    demandMultiplier={demandMultiplier}
                  />
                </div>
              </section>

              {/* Section C (Concise Dashboard Action List): Top 2 AI Recommendations */}
              <section>
                <AiRecommendationsCard
                  plans={plans}
                  selectedPlanId={selectedPlanId}
                  onTakeAction={handleTakeAction}
                  onViewPlan={(plan) => setModalState({ mode: 'plan', plan })}
                  onReviewMedicine={(plan) => setModalState({ mode: 'review', plan })}
                  maxItems={2}
                  onViewAll={() => setActiveTab('redistribution')}
                />
              </section>
            </>
          ) : (
            <SecondaryViews
              activeTab={activeTab}
              theme={theme}
              inventoryLots={inventoryLots}
              medicines={INITIAL_MEDICINES}
              facilities={INITIAL_FACILITIES}
              demandMultiplier={demandMultiplier}
              settings={settings}
              onUpdateSettings={setSettings}
              forecast={forecast}
              facilitySummaries={facilitySummaries}
              plans={plans}
              selectedPlanId={selectedPlanId}
              onSelectPlan={setSelectedPlanId}
              onApproveTransfer={handleApproveTransfer}
              transferLog={transferLog}
              procurementLog={procurementLog}
              onPlacePurchaseOrder={handlePlacePurchaseOrder}
              impact={impact}
              onTakeAction={handleTakeAction}
              onViewPlan={(plan) => setModalState({ mode: 'plan', plan })}
              onReviewMedicine={(plan) => setModalState({ mode: 'review', plan })}
            />
          )}
        </div>
      </main>

      {/* Detail / Audit Modal */}
      <PlanModal
        modalState={modalState}
        onClose={() => setModalState(null)}
        onApproveTransfer={handleApproveTransfer}
        inventoryLots={inventoryLots}
        facilities={INITIAL_FACILITIES}
        medicines={INITIAL_MEDICINES}
        demandMultiplier={demandMultiplier}
        settings={settings}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed right-6 bottom-6 z-50 max-w-md rounded-xl border border-emerald-500/40 bg-white/95 px-4 py-3 text-sm font-medium text-emerald-900 shadow-xl backdrop-blur-md dark:border-emerald-400/40 dark:bg-[#0b1e38]/95 dark:text-emerald-200">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

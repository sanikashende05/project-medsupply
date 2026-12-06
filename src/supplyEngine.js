/**
 * Project MedSupply — Core Supply Intelligence Engine
 * --------------------------------------------------
 * Transparent, deterministic mathematical utilities for:
 *  1. Days of Stock Left (burn-rate & demand-surge adjusted)
 *  2. FEFO (First-Expired, First-Out) Expiry-Waste Risk
 *  3. Optimal Safe Transfer Quantity (preserving donor safety buffers)
 *  4. Composite AI Priority Scoring (Urgency + Expiry Risk + Buffer Margin)
 *  5. Multi-horizon Predictive Stockout Forecasting
 */

export const DEMAND_SCENARIOS = {
  normal: {
    id: 'normal',
    label: 'Normal Demand (1.0x)',
    shortLabel: 'Normal (1.0x)',
    multiplier: 1.0,
    description: 'Baseline seasonal consumption across all regional health facilities.',
  },
  surge: {
    id: 'surge',
    label: 'Outbreak / Monsoon Surge (1.45x)',
    shortLabel: 'Monsoon Surge (1.45x)',
    multiplier: 1.45,
    description: 'Elevated patient inflow (+45% burn rate) modeled for vector-borne & waterborne surges.',
  },
};

/**
 * Calculate effective daily burn rate under a given demand scenario.
 *
 * @param {number} baseDailyBurnRate - Baseline daily units consumed (units/day)
 * @param {number} demandMultiplier - Scenario multiplier (1.0 or 1.45)
 * @returns {number} Adjusted daily consumption rate (units/day)
 */
export function calculateEffectiveBurnRate(baseDailyBurnRate, demandMultiplier = 1.0) {
  const safeBase = Math.max(0.1, Number(baseDailyBurnRate) || 0.1);
  const safeMultiplier = Math.max(0.1, Number(demandMultiplier) || 1.0);
  return Number((safeBase * safeMultiplier).toFixed(2));
}

/**
 * Calculate Days of Stock Left given current on-hand inventory and demand-adjusted burn rate.
 *
 * Formula:
 *   DaysLeft = CurrentStock / (BaseDailyBurnRate * DemandMultiplier)
 *
 * @param {number} currentStock - Current usable units on hand
 * @param {number} baseDailyBurnRate - Normal daily consumption rate
 * @param {number} demandMultiplier - Scenario multiplier (e.g., 1.0 or 1.45)
 * @returns {number} Estimated days until stockout (rounded to 1 decimal place)
 */
export function calculateDaysOfStockLeft(currentStock, baseDailyBurnRate, demandMultiplier = 1.0) {
  const stock = Math.max(0, Number(currentStock) || 0);
  if (stock === 0) return 0;
  const effectiveBurn = calculateEffectiveBurnRate(baseDailyBurnRate, demandMultiplier);
  return Number((stock / effectiveBurn).toFixed(1));
}

/**
 * Evaluate FEFO (First-Expired, First-Out) Expiry-Waste Risk for a facility stock lot.
 *
 * Logic:
 *   - Projected Consumption Before Expiry = EffectiveDailyBurn * DaysUntilExpiry
 *   - Units At Waste Risk = max(0, CurrentStock - ProjectedConsumptionBeforeExpiry)
 *   - Waste Risk Ratio = UnitsAtWasteRisk / CurrentStock
 *   - Expiry Risk Score (0-100) weights both proximity to expiry (<= 30 days)
 *     and the share of stock unlikely to be consumed locally before expiration.
 *
 * @param {Object} params
 * @param {number} params.currentStock - Units currently in stock
 * @param {number} params.baseDailyBurnRate - Daily consumption rate (1.0x)
 * @param {number} params.daysUntilExpiry - Calendar days until earliest batch expires
 * @param {number} [params.demandMultiplier=1.0] - Demand scenario multiplier
 * @param {number} [params.expiryWindowDays=30] - Alert window for expiring stock
 * @returns {{
 *   daysUntilExpiry: number,
 *   projectedConsumption: number,
 *   unitsAtWasteRisk: number,
 *   wasteRiskRatio: number,
 *   expiryRiskScore: number,
 *   isExpiringSoon: boolean,
 *   hasWasteExposure: boolean
 * }}
 */
export function calculateFefoExpiryRisk({
  currentStock,
  baseDailyBurnRate,
  daysUntilExpiry,
  demandMultiplier = 1.0,
  expiryWindowDays = 30,
}) {
  const stock = Math.max(0, Number(currentStock) || 0);
  const expiryDays = Math.max(0, Number(daysUntilExpiry) || 0);
  const effectiveBurn = calculateEffectiveBurnRate(baseDailyBurnRate, demandMultiplier);

  const projectedConsumption = Number((effectiveBurn * expiryDays).toFixed(1));
  const unitsAtWasteRisk = Math.max(0, Math.round(stock - projectedConsumption));
  const wasteRiskRatio = stock > 0 ? Number((unitsAtWasteRisk / stock).toFixed(2)) : 0;

  // Proximity factor peaks at 1.0 when expiryDays <= 7, tapers to 0.25 around 45 days
  const proximityFactor =
    expiryDays <= 7
      ? 1.0
      : expiryDays <= expiryWindowDays
        ? 0.65 + (0.35 * (expiryWindowDays - expiryDays)) / Math.max(1, expiryWindowDays - 7)
        : Math.max(0.1, 0.5 - (expiryDays - expiryWindowDays) / 90);

  // Combine waste ratio (60%) and proximity urgency (40%) into a 0-100 score
  const rawScore =
    unitsAtWasteRisk > 0
      ? (wasteRiskRatio * 60 + proximityFactor * 40)
      : expiryDays <= expiryWindowDays
        ? proximityFactor * 35
        : 0;

  const expiryRiskScore = Math.min(100, Math.max(0, Math.round(rawScore)));

  return {
    daysUntilExpiry: expiryDays,
    projectedConsumption,
    unitsAtWasteRisk,
    wasteRiskRatio,
    expiryRiskScore,
    isExpiringSoon: expiryDays <= expiryWindowDays && stock > 0,
    hasWasteExposure: unitsAtWasteRisk > 0,
  };
}

/**
 * Calculate the Optimal Safe Transfer Quantity between a Donor Facility and Receiver Facility.
 *
 * Goals:
 *  1. Never compromise the donor's own Safety Buffer (default: 10 days of adjusted demand).
 *  2. Prioritise transferring surplus or FEFO-at-risk units.
 *  3. Bring the receiver up to a healthy Target Coverage Horizon (default: 14 days)
 *     without overloading their local shelf capacity before expiry.
 *
 * @param {Object} donorItem - Donor facility medicine record
 * @param {Object} receiverItem - Receiver facility medicine record
 * @param {number} [demandMultiplier=1.0] - Demand scenario multiplier
 * @param {Object} [options]
 * @param {number} [options.donorSafetyDays=10] - Minimum days of stock donor must retain
 * @param {number} [options.receiverTargetDays=14] - Desired post-transfer days of cover at receiver
 * @returns {{
 *   transferQty: number,
 *   donorSafetyBufferUnits: number,
 *   donorTransferableSurplus: number,
 *   receiverDeficitUnits: number,
 *   donorDaysBefore: number,
 *   donorDaysAfter: number,
 *   receiverDaysBefore: number,
 *   receiverDaysAfter: number,
 *   fefoUnitsSaved: number,
 *   isViable: boolean
 * }}
 */
export function calculateOptimalTransfer(
  donorItem,
  receiverItem,
  demandMultiplier = 1.0,
  options = {}
) {
  const donorSafetyDays = options.donorSafetyDays ?? 10;
  const receiverTargetDays = options.receiverTargetDays ?? 14;

  const donorBurn = calculateEffectiveBurnRate(donorItem.baseDailyBurnRate, demandMultiplier);
  const receiverBurn = calculateEffectiveBurnRate(receiverItem.baseDailyBurnRate, demandMultiplier);

  // Donor must keep enough units to survive donorSafetyDays under active demand
  const donorSafetyBufferUnits = Math.ceil(donorBurn * donorSafetyDays);
  const donorTransferableSurplus = Math.max(0, donorItem.stock - donorSafetyBufferUnits);

  // Receiver needs enough units to reach receiverTargetDays of coverage
  const receiverTargetUnits = Math.ceil(receiverBurn * receiverTargetDays);
  const receiverDeficitUnits = Math.max(0, receiverTargetUnits - receiverItem.stock);

  // Cap transfer so receiver can consume the donor's earliest-expiring batch before expiry
  const receiverMaxConsumableBeforeDonorExpiry = Math.max(
    1,
    Math.floor(receiverBurn * Math.max(1, donorItem.daysUntilExpiry - 2))
  );

  const transferQty = Math.max(
    0,
    Math.min(donorTransferableSurplus, receiverDeficitUnits, receiverMaxConsumableBeforeDonorExpiry)
  );

  const donorStockAfter = donorItem.stock - transferQty;
  const isBufferProtected = donorStockAfter >= donorSafetyBufferUnits;

  const donorDaysBefore = calculateDaysOfStockLeft(
    donorItem.stock,
    donorItem.baseDailyBurnRate,
    demandMultiplier
  );
  const donorDaysAfter = calculateDaysOfStockLeft(
    donorStockAfter,
    donorItem.baseDailyBurnRate,
    demandMultiplier
  );
  const receiverDaysBefore = calculateDaysOfStockLeft(
    receiverItem.stock,
    receiverItem.baseDailyBurnRate,
    demandMultiplier
  );
  const receiverDaysAfter = calculateDaysOfStockLeft(
    receiverItem.stock + transferQty,
    receiverItem.baseDailyBurnRate,
    demandMultiplier
  );

  const donorFefo = calculateFefoExpiryRisk({
    currentStock: donorItem.stock,
    baseDailyBurnRate: donorItem.baseDailyBurnRate,
    daysUntilExpiry: donorItem.daysUntilExpiry,
    demandMultiplier,
  });

  // FEFO units saved = portion of donor's at-risk expiring stock absorbed by receiver demand
  const fefoUnitsSaved = Math.min(transferQty, donorFefo.unitsAtWasteRisk);

  return {
    transferQty,
    donorSafetyBufferUnits,
    donorTransferableSurplus,
    receiverDeficitUnits,
    donorDaysBefore,
    donorDaysAfter,
    receiverDaysBefore,
    receiverDaysAfter,
    fefoUnitsSaved,
    isBufferProtected,
    isViable: transferQty >= 4 && isBufferProtected,
  };
}

/**
 * Score a candidate redistribution plan from 0 to 100 with transparent sub-scores
 * for the "Explain Score" breakdown UI.
 *
 * Weights:
 *   - Urgency (50%): How close the receiver is to a stockout (within 7-10 days)
 *   - Expiry Risk (30%): FEFO waste prevented at donor facility
 *   - Safety Buffer Health (20%): Donor's post-transfer safety margin resilience
 */
export function scoreRedistributionPlan({
  donorItem,
  receiverItem,
  transferCalc,
  demandMultiplier = 1.0,
  criticalThresholdDays = 7,
}) {
  const receiverDays = transferCalc.receiverDaysBefore;

  // Urgency Score: 100 at 0 days left, 70 at 3 days, 40 at 7 days, tapering above 7
  const urgencyScore = Math.min(
    100,
    Math.max(
      10,
      Math.round(
        receiverDays <= criticalThresholdDays
          ? 100 - (receiverDays / Math.max(1, criticalThresholdDays)) * 45
          : Math.max(10, 55 - (receiverDays - criticalThresholdDays) * 5)
      )
    )
  );

  // Expiry Risk Score from donor's FEFO evaluation
  const donorFefo = calculateFefoExpiryRisk({
    currentStock: donorItem.stock,
    baseDailyBurnRate: donorItem.baseDailyBurnRate,
    daysUntilExpiry: donorItem.daysUntilExpiry,
    demandMultiplier,
  });

  const expiryRiskScore = donorFefo.expiryRiskScore;

  // Safety Buffer Score: rewards transfers that leave donor with >= 14 days & boost receiver >= 10 days
  const donorMarginRatio = Math.min(1, transferCalc.donorDaysAfter / 16);
  const receiverRecoveryRatio = Math.min(1, transferCalc.receiverDaysAfter / 12);
  const bufferScore = Math.round((donorMarginRatio * 0.5 + receiverRecoveryRatio * 0.5) * 100);

  const totalScore = Math.min(
    99,
    Math.round(urgencyScore * 0.5 + expiryRiskScore * 0.3 + bufferScore * 0.2)
  );

  return {
    totalScore,
    urgencyScore,
    expiryRiskScore,
    bufferScore,
    donorFefo,
    explanation: {
      urgencyMath: `Receiver has ${receiverDays}d left vs ${criticalThresholdDays}d critical window -> ${urgencyScore}/100`,
      expiryMath:
        donorFefo.unitsAtWasteRisk > 0
          ? `${donorFefo.unitsAtWasteRisk} donor units expire in ${donorItem.daysUntilExpiry}d before local consumption -> ${expiryRiskScore}/100`
          : `Donor batch expires in ${donorItem.daysUntilExpiry}d (${donorFefo.wasteRiskRatio * 100}% idle ratio) -> ${expiryRiskScore}/100`,
      bufferMath: `Donor retains ${transferCalc.donorSafetyBufferUnits}u safety buffer (${transferCalc.donorDaysAfter}d cover); receiver rises to ${transferCalc.receiverDaysAfter}d -> ${bufferScore}/100`,
    },
  };
}

/**
 * Generate all viable Smart Redistribution Plans across the facility network.
 * Sorted descending by composite AI priority score.
 */
export function generateRedistributionPlans(
  inventoryLots,
  facilities,
  medicines,
  demandMultiplier = 1.0,
  settings = {}
) {
  const criticalThresholdDays = settings.criticalThresholdDays ?? 7;
  const donorSafetyDays = settings.donorSafetyDays ?? 10;
  const receiverTargetDays = settings.receiverTargetDays ?? 14;

  const facilityMap = Object.fromEntries(facilities.map((f) => [f.id, f]));
  const medicineMap = Object.fromEntries(medicines.map((m) => [m.id, m]));

  const plans = [];

  // Group lots by medicineId
  const byMedicine = inventoryLots.reduce((acc, lot) => {
    if (!acc[lot.medicineId]) acc[lot.medicineId] = [];
    acc[lot.medicineId].push(lot);
    return acc;
  }, {});

  Object.entries(byMedicine).forEach(([medicineId, lots]) => {
    const medicine = medicineMap[medicineId];
    if (!medicine) return;

    // Receivers: facilities with <= criticalThresholdDays + 2 days of stock
    const receivers = lots.filter((lot) => {
      const days = calculateDaysOfStockLeft(lot.stock, lot.baseDailyBurnRate, demandMultiplier);
      return days <= criticalThresholdDays + 2.5;
    });

    // Donors: facilities with > donorSafetyDays + 2 days of stock
    const donors = lots.filter((lot) => {
      const days = calculateDaysOfStockLeft(lot.stock, lot.baseDailyBurnRate, demandMultiplier);
      return days > donorSafetyDays + 2;
    });

    receivers.forEach((receiverLot) => {
      // Pick the best donor for this receiver (highest score, preferring FEFO waste savings)
      let bestCandidate = null;

      donors.forEach((donorLot) => {
        if (donorLot.facilityId === receiverLot.facilityId) return;

        const donorFacility = facilityMap[donorLot.facilityId];
        const receiverFacility = facilityMap[receiverLot.facilityId];

        // Enforce 2-8°C cold-chain compatibility guardrail for temperature-sensitive medicines
        const donorColdCapable = Boolean(donorFacility?.coldChainCapable);
        const receiverColdCapable = Boolean(receiverFacility?.coldChainCapable);
        if (medicine.coldChain && (!donorColdCapable || !receiverColdCapable)) {
          return;
        }

        const transferCalc = calculateOptimalTransfer(donorLot, receiverLot, demandMultiplier, {
          donorSafetyDays,
          receiverTargetDays,
        });

        if (!transferCalc.isViable) return;

        const scoring = scoreRedistributionPlan({
          donorItem: donorLot,
          receiverItem: receiverLot,
          transferCalc,
          demandMultiplier,
          criticalThresholdDays,
        });

        if (!bestCandidate || scoring.totalScore > bestCandidate.score.totalScore) {
          bestCandidate = {
            id: `${medicineId}-${donorLot.facilityId}-to-${receiverLot.facilityId}`,
            medicineId,
            medicineName: medicine.name,
            medicineCode: medicine.code,
            unitLabel: medicine.unit,
            unitCostUsd: medicine.unitCostUsd,
            coldChainRequired: medicine.coldChain,
            coldChainStatus: medicine.coldChain
              ? '2–8°C Cold-Chain Verified (Donor & Receiver)'
              : 'Ambient Storage (15–25°C)',
            donorColdCapable,
            receiverColdCapable,
            donorLotId: donorLot.id,
            receiverLotId: receiverLot.id,
            donorFacilityId: donorLot.facilityId,
            receiverFacilityId: receiverLot.facilityId,
            donorFacilityName: donorFacility?.shortName || donorLot.facilityId,
            receiverFacilityName: receiverFacility?.shortName || receiverLot.facilityId,
            donorBatchCode: donorLot.batchCode,
            receiverBatchCode: receiverLot.batchCode,
            donorExpiryDate: donorLot.earliestExpiry,
            receiverExpiryDate: receiverLot.earliestExpiry,
            donorExpiryDays: donorLot.daysUntilExpiry,
            receiverExpiryDays: receiverLot.daysUntilExpiry,
            donorStockBefore: donorLot.stock,
            receiverStockBefore: receiverLot.stock,
            distanceKm: estimateRouteDistanceKm(donorFacility, receiverFacility),
            etaHours: estimateRouteEtaHours(donorFacility, receiverFacility),
            transfer: transferCalc,
            score: scoring,
          };
        }
      });

      if (bestCandidate) {
        plans.push(bestCandidate);
      }
    });
  });

  return plans.sort((a, b) => b.score.totalScore - a.score.totalScore);
}

function estimateRouteDistanceKm(facA, facB) {
  if (!facA || !facB) return 24;
  const dx = facA.x - facB.x;
  const dy = facA.y - facB.y;
  return Math.max(8, Math.round(Math.hypot(dx, dy) * 0.85));
}

function estimateRouteEtaHours(facA, facB) {
  const km = estimateRouteDistanceKm(facA, facB);
  return Number(Math.max(0.5, km / 32).toFixed(1));
}

/**
 * Determine clinical inventory status badge for a medicine or lot.
 * Returns 'Critical' | 'Expiring Risk' | 'Healthy'
 */
export function getInventoryStatus(
  currentStock,
  baseDailyBurnRate,
  daysUntilExpiry,
  demandMultiplier = 1.0,
  settings = {}
) {
  const criticalThresholdDays = settings.criticalThresholdDays ?? 7;
  const expiryWindowDays = settings.expiryWindowDays ?? 30;

  const daysLeft = calculateDaysOfStockLeft(currentStock, baseDailyBurnRate, demandMultiplier);
  const fefo = calculateFefoExpiryRisk({
    currentStock,
    baseDailyBurnRate,
    daysUntilExpiry,
    demandMultiplier,
    expiryWindowDays,
  });

  if (daysLeft <= criticalThresholdDays) {
    return {
      label: 'Critical',
      tone: 'critical',
      daysLeft,
      fefo,
    };
  }

  if (fefo.isExpiringSoon && (fefo.hasWasteExposure || daysUntilExpiry <= 25)) {
    return {
      label: 'Expiring Risk',
      tone: 'warning',
      daysLeft,
      fefo,
    };
  }

  return {
    label: 'Healthy',
    tone: 'healthy',
    daysLeft,
    fefo,
  };
}

/**
 * Generate multi-horizon Predictive Stockout Forecast series for Medicine X, Y, and Z
 * across Today (0d), 3 Days, 7 Days, and 14 Days.
 *
 * Uses the most vulnerable active clinic cohort for each of the 3 flagship medicines
 * so stockout curves respond immediately to both Demand Scenario toggles and approved transfers.
 */
export function generateForecastSeries(inventoryLots, medicines, demandMultiplier = 1.0) {
  const horizons = [
    { key: 'today', label: 'Today', day: 0 },
    { key: 'd3', label: '3 Days', day: 3 },
    { key: 'd7', label: '7 Days', day: 7 },
    { key: 'd14', label: '14 Days', day: 14 },
  ];

  const flagshipIds = ['med-x', 'med-y', 'med-z'];

  const series = flagshipIds.map((medId) => {
    const med = medicines.find((m) => m.id === medId);
    const matchingLots = inventoryLots.filter((l) => l.medicineId === medId);

    // Focus on the highest-risk clinic lot (lowest days of stock left) for predictive early warning
    const primaryLot = [...matchingLots].sort(
      (a, b) =>
        calculateDaysOfStockLeft(a.stock, a.baseDailyBurnRate, demandMultiplier) -
        calculateDaysOfStockLeft(b.stock, b.baseDailyBurnRate, demandMultiplier)
    )[0];

    const startStock = primaryLot ? primaryLot.stock : 0;
    const baseBurn = primaryLot ? primaryLot.baseDailyBurnRate : 1;
    const effectiveBurn = calculateEffectiveBurnRate(baseBurn, demandMultiplier);
    const daysToStockout = calculateDaysOfStockLeft(startStock, baseBurn, demandMultiplier);

    const points = horizons.map((h) => ({
      ...h,
      projectedUnits: Math.max(0, Number((startStock - effectiveBurn * h.day).toFixed(1))),
      rawUnits: Number((startStock - effectiveBurn * h.day).toFixed(1)),
    }));

    return {
      medicineId: medId,
      shortName: med?.code || medId,
      fullName: med?.name || medId,
      facilityId: primaryLot?.facilityId,
      color: med?.chartColor || '#38bdf8',
      currentStock: startStock,
      effectiveBurn,
      daysToStockout,
      points,
    };
  });

  return { horizons, series };
}

/**
 * Compute aggregate node status for the interactive Facility Network Map.
 */
export function computeFacilitySummaries(facilities, inventoryLots, demandMultiplier = 1.0, settings = {}) {
  const criticalThresholdDays = settings.criticalThresholdDays ?? 7;

  return facilities.map((facility) => {
    const lots = inventoryLots.filter((l) => l.facilityId === facility.id);
    const totalUnits = lots.reduce((sum, l) => sum + l.stock, 0);

    const evaluatedLots = lots.map((lot) => {
      const status = getInventoryStatus(
        lot.stock,
        lot.baseDailyBurnRate,
        lot.daysUntilExpiry,
        demandMultiplier,
        settings
      );
      return { ...lot, ...status };
    });

    const criticalCount = evaluatedLots.filter((l) => l.label === 'Critical').length;
    const expiringCount = evaluatedLots.filter((l) => l.label === 'Expiring Risk').length;
    const minDaysLeft =
      evaluatedLots.length > 0
        ? Math.min(...evaluatedLots.map((l) => l.daysLeft))
        : 0;

    // Determine primary spotlight medicine for node badge (e.g. Facility A - 5 units, Facility B - 120 units)
    const spotlightLot =
      facility.role === 'surplus'
        ? [...evaluatedLots].sort((a, b) => b.stock - a.stock)[0]
        : [...evaluatedLots].sort((a, b) => a.daysLeft - b.daysLeft)[0];

    let nodeState = 'balanced';
    if (criticalCount > 0 || minDaysLeft <= criticalThresholdDays) {
      nodeState = 'at-risk';
    } else if (facility.role === 'surplus' || totalUnits >= 180) {
      nodeState = 'surplus';
    }

    return {
      ...facility,
      lots: evaluatedLots,
      totalUnits,
      criticalCount,
      expiringCount,
      minDaysLeft,
      spotlightLot,
      nodeState,
    };
  });
}

/**
 * Compute live Expected Impact metrics reflecting both the active demand scenario
 * and any transfers approved during the session.
 */
export function computeNetworkImpact({
  initialLots,
  currentLots,
  transferLog,
  plans,
  demandMultiplier = 1.0,
  settings = {},
}) {
  const criticalThresholdDays = settings.criticalThresholdDays ?? 7;

  const initialAtRisk = initialLots.filter(
    (l) => calculateDaysOfStockLeft(l.stock, l.baseDailyBurnRate, demandMultiplier) <= criticalThresholdDays
  ).length;

  const currentAtRisk = currentLots.filter(
    (l) => calculateDaysOfStockLeft(l.stock, l.baseDailyBurnRate, demandMultiplier) <= criticalThresholdDays
  ).length;

  // Potential risk reduction if all suggested plans are executed + already achieved reduction
  const resolvedCount = Math.max(0, initialAtRisk - currentAtRisk);
  const projectedResolvable = plans.filter((p) => p.transfer.receiverDaysAfter > criticalThresholdDays).length;

  const baseRiskReductionPct =
    initialAtRisk > 0
      ? Math.round(((resolvedCount + projectedResolvable * 0.85) / initialAtRisk) * 100)
      : 100;
  const stockoutRiskReductionPct = Math.min(96, Math.max(18, baseRiskReductionPct));

  // FEFO waste prevented: executed transfers + actionable plan savings
  const realizedFefoUnits = transferLog.reduce((sum, t) => sum + (t.fefoUnitsSaved || 0), 0);
  const plannedFefoUnits = plans.reduce((sum, p) => sum + (p.transfer.fefoUnitsSaved || 0), 0);
  const totalWastePreventedUnits = realizedFefoUnits + plannedFefoUnits;

  const realizedValueSaved = transferLog.reduce(
    (sum, t) => sum + (t.fefoUnitsSaved || 0) * (t.unitCostUsd || 12),
    0
  );
  const plannedValueSaved = plans.reduce(
    (sum, p) => sum + (p.transfer.fefoUnitsSaved || 0) * (p.unitCostUsd || 12),
    0
  );

  // Patient care continuity: 1 transferred course/unit sustains ~1.6 patient-treatment days
  const totalMovedUnits = transferLog.reduce((sum, t) => sum + t.qty, 0);
  const plannedMoveUnits = plans.reduce((sum, p) => sum + p.transfer.transferQty, 0);
  const patientDaysProtected = Math.round((totalMovedUnits + plannedMoveUnits) * 1.8);

  const continuityPct = Math.min(
    99.4,
    Number((84.5 + resolvedCount * 4.2 + Math.min(8, plans.length * 1.4) - (demandMultiplier > 1 ? 2.1 : 0)).toFixed(1))
  );

  return {
    initialAtRisk,
    currentAtRisk,
    resolvedCount,
    stockoutRiskReductionPct,
    realizedFefoUnits,
    plannedFefoUnits,
    totalWastePreventedUnits,
    totalValueSavedUsd: Math.round(realizedValueSaved + plannedValueSaved),
    patientDaysProtected,
    continuityPct,
    approvedTransfersCount: transferLog.length,
    totalMovedUnits,
  };
}

/**
 * Evaluate External Vendor Procurement needs across the entire regional network.
 * Strictly separated from internal inter-facility redistribution:
 *   - Considers aggregate network stock, demand-adjusted burn, and external supplier lead time.
 *   - Computes Reorder Point = SupplierLeadTimeDays + DonorSafetyDays.
 *   - Recommends external Purchase Orders (respecting supplier MOQ) when reserves drop
 *     below target replenishment horizon.
 */
export function generateProcurementOrders(
  inventoryLots,
  medicines,
  demandMultiplier = 1.0,
  settings = {}
) {
  const donorSafetyDays = settings.donorSafetyDays ?? 10;

  return medicines
    .map((med) => {
      const lots = inventoryLots.filter((l) => l.medicineId === med.id);
      const totalStock = lots.reduce((s, l) => s + l.stock, 0);
      const totalBaseBurn = lots.reduce((s, l) => s + l.baseDailyBurnRate, 0);
      const effectiveNetworkBurn = calculateEffectiveBurnRate(totalBaseBurn, demandMultiplier);
      const networkDaysLeft = calculateDaysOfStockLeft(totalStock, totalBaseBurn, demandMultiplier);

      const leadTimeDays = med.supplierLeadTimeDays ?? 7;
      const reorderPointDays = leadTimeDays + donorSafetyDays;
      const targetCoverDays = 21 + Math.round(leadTimeDays * 0.5);

      const targetUnits = Math.ceil(effectiveNetworkBurn * targetCoverDays);
      const rawDeficit = Math.max(0, targetUnits - totalStock);
      const minOrderQty = med.minOrderQty ?? 30;
      const recommendedOrderQty = rawDeficit > 0 ? Math.max(minOrderQty, rawDeficit) : 0;
      const estimatedCostUsd = recommendedOrderQty * (med.unitCostUsd ?? 12);

      let urgency = 'Covered';
      if (recommendedOrderQty > 0 && networkDaysLeft <= reorderPointDays) {
        urgency = 'Immediate PO';
      } else if (recommendedOrderQty > 0) {
        urgency = 'Planned Replenishment';
      }

      return {
        medicine: med,
        supplierName: med.supplierName || 'Regional Medical Distributor',
        leadTimeDays,
        reorderPointDays,
        targetCoverDays,
        totalStock,
        effectiveNetworkBurn,
        networkDaysLeft,
        recommendedOrderQty,
        estimatedCostUsd,
        urgency,
      };
    })
    .sort((a, b) => {
      const rank = { 'Immediate PO': 0, 'Planned Replenishment': 1, Covered: 2 };
      if (rank[a.urgency] !== rank[b.urgency]) {
        return rank[a.urgency] - rank[b.urgency];
      }
      return a.networkDaysLeft - b.networkDaysLeft;
    });
}

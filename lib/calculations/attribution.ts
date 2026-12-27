import type {
  AttributionResult,
  FullBillHistorySummary,
  NormalizedBillRecord,
} from "@/types";
import { ExhibitRegistry } from "./exhibits";
import { calculatePercentageChange, roundTo } from "./normalization";

/**
 * Aggregates all available billing periods (including all previous months and
 * effective meter rates) into a full-history summary for baseline comparison
 * and meter-rate verification.
 */
export function computeFullBillHistorySummary(
  allBills: NormalizedBillRecord[],
  previousBill: NormalizedBillRecord,
  currentBill: NormalizedBillRecord
): FullBillHistorySummary {
  const dataset = allBills.length > 0 ? allBills : [previousBill, currentBill];
  const currIdx = dataset.findIndex((b) => b.id === currentBill.id);
  const priorBills =
    currIdx > 0
      ? dataset.slice(0, currIdx)
      : dataset.filter((b) => b.id !== currentBill.id);
  const effectivePrior = priorBills.length > 0 ? priorBills : [previousBill];

  const totalDaysCovered = dataset.reduce((s, b) => s + b.billingDays, 0);
  const totalKwhAllBills = roundTo(
    dataset.reduce((s, b) => s + b.totalKwh, 0),
    2
  );
  const totalBillInrAllBills = roundTo(
    dataset.reduce((s, b) => s + b.totalBillInr, 0),
    2
  );
  const weightedMeterRatePerKwh =
    totalKwhAllBills > 0
      ? roundTo(totalBillInrAllBills / totalKwhAllBills, 4)
      : currentBill.effectiveRatePerKwh;

  const priorDaysSum = effectivePrior.reduce((s, b) => s + b.billingDays, 0);
  const priorKwhSum = effectivePrior.reduce((s, b) => s + b.totalKwh, 0);
  const priorInrSum = effectivePrior.reduce((s, b) => s + b.totalBillInr, 0);

  const previousMonthsAvgBillInr = roundTo(priorInrSum / effectivePrior.length, 2);
  const previousMonthsAvgDailyKwh =
    priorDaysSum > 0 ? roundTo(priorKwhSum / priorDaysSum, 2) : 0;
  const previousMonthsAvgRatePerKwh =
    priorKwhSum > 0
      ? roundTo(priorInrSum / priorKwhSum, 4)
      : previousBill.effectiveRatePerKwh;
  const previousMonthsAvgBillingDays = roundTo(
    priorDaysSum / effectivePrior.length,
    1
  );

  const currDailyExact = currentBill.totalKwh / currentBill.billingDays;
  const prevRateExact =
    previousBill.totalKwh > 0
      ? roundTo(previousBill.totalBillInr / previousBill.totalKwh, 4)
      : previousBill.tariffRatePerKwh;
  const currRateExact =
    currentBill.totalKwh > 0
      ? roundTo(currentBill.totalBillInr / currentBill.totalKwh, 4)
      : currentBill.tariffRatePerKwh;

  const currentVsHistoryDailyKwhPct =
    calculatePercentageChange(previousMonthsAvgDailyKwh, currDailyExact) ?? 0;
  const currentVsHistoryRatePerKwhDelta = roundTo(
    currRateExact - previousMonthsAvgRatePerKwh,
    4
  );

  const meterBills = dataset.filter(
    (b) => b.previousReadingKwh !== undefined && b.currentReadingKwh !== undefined
  );
  const totalMeteredDiffKwh =
    meterBills.length > 0
      ? roundTo(
          meterBills.reduce(
            (s, b) => s + ((b.currentReadingKwh ?? 0) - (b.previousReadingKwh ?? 0)),
            0
          ),
          2
        )
      : undefined;

  const fixedBills = dataset.filter((b) => b.fixedChargeInr !== undefined);
  const totalFixedChargeInr =
    fixedBills.length > 0
      ? roundTo(
          fixedBills.reduce((s, b) => s + (b.fixedChargeInr ?? 0), 0),
          2
        )
      : undefined;

  const dutyBills = dataset.filter((b) => b.electricityDutyInr !== undefined);
  const totalElectricityDutyInr =
    dutyBills.length > 0
      ? roundTo(
          dutyBills.reduce((s, b) => s + (b.electricityDutyInr ?? 0), 0),
          2
        )
      : undefined;

  return {
    totalMonthsCount: dataset.length,
    totalDaysCovered,
    totalKwhAllBills,
    totalBillInrAllBills,
    weightedMeterRatePerKwh,
    previousMonthsCount: effectivePrior.length,
    previousMonthsAvgBillInr,
    previousMonthsAvgDailyKwh,
    previousMonthsAvgRatePerKwh,
    previousMonthsAvgBillingDays,
    previousRatePerKwh: prevRateExact,
    currentRatePerKwh: currRateExact,
    currentVsHistoryDailyKwhPct,
    currentVsHistoryRatePerKwhDelta,
    ...(totalMeteredDiffKwh !== undefined ? { totalMeteredDiffKwh } : {}),
    ...(totalFixedChargeInr !== undefined ? { totalFixedChargeInr } : {}),
    ...(totalElectricityDutyInr !== undefined ? { totalElectricityDutyInr } : {}),
  };
}

/**
 * Exact rupee attribution decomposing bill difference into:
 * 1. Extended / shorter billing period impact
 * 2. Higher / lower normalized daily consumption impact
 * 3. Effective tariff variance impact (₹0 when rate is identical)
 *
 * Mathematically guarantees:
 *   billingPeriodImpactInr + usageIncreaseImpactInr + tariffVarianceImpactInr
 *   === currentBillInr - previousBillInr
 */
export function calculateAttribution(
  previousBill: NormalizedBillRecord,
  currentBill: NormalizedBillRecord,
  registry: ExhibitRegistry = new ExhibitRegistry(),
  allBills?: NormalizedBillRecord[]
): AttributionResult {
  const prevDailyKwhExact = previousBill.totalKwh / previousBill.billingDays;
  const currDailyKwhExact = currentBill.totalKwh / currentBill.billingDays;
  const prevRateExact =
    previousBill.totalKwh > 0
      ? previousBill.totalBillInr / previousBill.totalKwh
      : previousBill.tariffRatePerKwh;
  const currRateExact =
    currentBill.totalKwh > 0
      ? currentBill.totalBillInr / currentBill.totalKwh
      : currentBill.tariffRatePerKwh;

  const extraBillingDays = currentBill.billingDays - previousBill.billingDays;
  const billingPeriodImpactKwh = extraBillingDays * prevDailyKwhExact;
  const billingPeriodImpactInr = billingPeriodImpactKwh * prevRateExact;

  const expectedKwhAtCurrentDays = currentBill.billingDays * prevDailyKwhExact;
  const usageIncreaseImpactKwh = currentBill.totalKwh - expectedKwhAtCurrentDays;
  const usageIncreaseImpactInr = usageIncreaseImpactKwh * prevRateExact;

  const tariffVarianceImpactInr = (currRateExact - prevRateExact) * currentBill.totalKwh;

  const totalBillDifferenceInr = currentBill.totalBillInr - previousBill.totalBillInr;
  const reconciledSumInr =
    billingPeriodImpactInr + usageIncreaseImpactInr + tariffVarianceImpactInr;
  const reconciliationDeltaInr = totalBillDifferenceInr - reconciledSumInr;

  const totalBillPctChange =
    calculatePercentageChange(previousBill.totalBillInr, currentBill.totalBillInr) ?? 0;
  const dailyKwhPctChange =
    calculatePercentageChange(prevDailyKwhExact, currDailyKwhExact) ?? 0;

  const isSyntheticCalc =
    previousBill.syntheticData && currentBill.syntheticData;

  const prevExhibit = registry.register({
    stableKey: `bill:${previousBill.id}`,
    title: `${previousBill.billLabel} Bill (Baseline)`,
    sourceType: "csv_row",
    value: previousBill.totalBillInr,
    unit: "INR",
    billLabel: previousBill.billLabel,
    syntheticData: previousBill.syntheticData,
    ...(previousBill.ingestionSource
      ? { ingestionSource: previousBill.ingestionSource }
      : {}),
    rawReference: {
      billId: previousBill.id,
      sourceFile: previousBill.sourceFile,
      ...(previousBill.sourceRowNumber !== undefined
        ? { sourceRowNumber: previousBill.sourceRowNumber }
        : {}),
      ...(previousBill.ingestionSource
        ? { ingestionSource: previousBill.ingestionSource }
        : {}),
      tariffCategory: previousBill.tariffCategory,
      startDate: previousBill.startDate,
      endDate: previousBill.endDate,
      billingDays: previousBill.billingDays,
      totalKwh: previousBill.totalKwh,
      totalBillInr: previousBill.totalBillInr,
      dailyKwh: roundTo(prevDailyKwhExact, 2),
    },
  });

  const currExhibit = registry.register({
    stableKey: `bill:${currentBill.id}`,
    title: `${currentBill.billLabel} Bill (Current)`,
    sourceType: "csv_row",
    value: currentBill.totalBillInr,
    unit: "INR",
    billLabel: currentBill.billLabel,
    syntheticData: currentBill.syntheticData,
    ...(currentBill.ingestionSource
      ? { ingestionSource: currentBill.ingestionSource }
      : {}),
    rawReference: {
      billId: currentBill.id,
      sourceFile: currentBill.sourceFile,
      ...(currentBill.sourceRowNumber !== undefined
        ? { sourceRowNumber: currentBill.sourceRowNumber }
        : {}),
      ...(currentBill.ingestionSource
        ? { ingestionSource: currentBill.ingestionSource }
        : {}),
      tariffCategory: currentBill.tariffCategory,
      startDate: currentBill.startDate,
      endDate: currentBill.endDate,
      billingDays: currentBill.billingDays,
      totalKwh: currentBill.totalKwh,
      totalBillInr: currentBill.totalBillInr,
      dailyKwh: roundTo(currDailyKwhExact, 2),
    },
  });

  const billingPeriodExhibit = registry.register({
    stableKey: `attribution:billing-period:${currentBill.id}`,
    title: "Extended Billing Period Impact",
    sourceType: "calculation",
    value: roundTo(billingPeriodImpactInr, 2),
    unit: "INR",
    billLabel: currentBill.billLabel,
    formula: `(${currentBill.billingDays} - ${previousBill.billingDays}) days × ${roundTo(prevDailyKwhExact, 2)} kWh/day × ₹${roundTo(prevRateExact, 2)}/kWh = ₹${roundTo(billingPeriodImpactInr, 2)}`,
    syntheticData: isSyntheticCalc,
    ...(currentBill.ingestionSource
      ? { ingestionSource: currentBill.ingestionSource }
      : {}),
    rawReference: {
      sourceFile: currentBill.sourceFile,
      ...(currentBill.sourceRowNumber !== undefined
        ? { sourceRowNumber: currentBill.sourceRowNumber }
        : {}),
      previousBillingDays: previousBill.billingDays,
      currentBillingDays: currentBill.billingDays,
      extraBillingDays,
      baselineDailyKwh: roundTo(prevDailyKwhExact, 2),
      billingPeriodImpactKwh: roundTo(billingPeriodImpactKwh, 2),
      ratePerKwh: roundTo(prevRateExact, 4),
    },
  });

  const usageExhibit = registry.register({
    stableKey: `attribution:usage-increase:${currentBill.id}`,
    title: "Higher Daily Consumption Impact",
    sourceType: "calculation",
    value: roundTo(usageIncreaseImpactInr, 2),
    unit: "INR",
    billLabel: currentBill.billLabel,
    formula: `(${currentBill.totalKwh} - ${roundTo(expectedKwhAtCurrentDays, 2)}) kWh × ₹${roundTo(prevRateExact, 2)}/kWh = ₹${roundTo(usageIncreaseImpactInr, 2)}`,
    syntheticData: isSyntheticCalc,
    ...(currentBill.ingestionSource
      ? { ingestionSource: currentBill.ingestionSource }
      : {}),
    rawReference: {
      sourceFile: currentBill.sourceFile,
      ...(currentBill.sourceRowNumber !== undefined
        ? { sourceRowNumber: currentBill.sourceRowNumber }
        : {}),
      currentTotalKwh: currentBill.totalKwh,
      expectedKwhAtCurrentDays: roundTo(expectedKwhAtCurrentDays, 2),
      usageIncreaseImpactKwh: roundTo(usageIncreaseImpactKwh, 2),
      previousDailyKwh: roundTo(prevDailyKwhExact, 2),
      currentDailyKwh: roundTo(currDailyKwhExact, 2),
      dailyKwhPctChange,
      ratePerKwh: roundTo(prevRateExact, 4),
    },
  });

  const tariffExhibit = registry.register({
    stableKey: `attribution:tariff-variance:${currentBill.id}`,
    title: "Tariff Rate Variance Impact",
    sourceType: "calculation",
    value: roundTo(tariffVarianceImpactInr, 2),
    unit: "INR",
    billLabel: currentBill.billLabel,
    formula: `(₹${roundTo(currRateExact, 4)} - ₹${roundTo(prevRateExact, 4)})/kWh × ${currentBill.totalKwh} kWh = ₹${roundTo(tariffVarianceImpactInr, 2)}`,
    syntheticData: isSyntheticCalc,
    ...(currentBill.ingestionSource
      ? { ingestionSource: currentBill.ingestionSource }
      : {}),
    rawReference: {
      sourceFile: currentBill.sourceFile,
      ...(currentBill.sourceRowNumber !== undefined
        ? { sourceRowNumber: currentBill.sourceRowNumber }
        : {}),
      previousEffectiveRate: roundTo(prevRateExact, 4),
      currentEffectiveRate: roundTo(currRateExact, 4),
      currentTotalKwh: currentBill.totalKwh,
    },
  });

  const totalExhibit = registry.register({
    stableKey: `attribution:total:${currentBill.id}`,
    title: "Total Bill Increase Reconciliation",
    sourceType: "calculation",
    value: roundTo(totalBillDifferenceInr, 2),
    unit: "INR",
    billLabel: currentBill.billLabel,
    formula: `₹${roundTo(billingPeriodImpactInr, 2)} + ₹${roundTo(usageIncreaseImpactInr, 2)} + ₹${roundTo(tariffVarianceImpactInr, 2)} = ₹${roundTo(reconciledSumInr, 2)}`,
    syntheticData: isSyntheticCalc,
    ...(currentBill.ingestionSource
      ? { ingestionSource: currentBill.ingestionSource }
      : {}),
    rawReference: {
      sourceFile: currentBill.sourceFile,
      ...(currentBill.sourceRowNumber !== undefined
        ? { sourceRowNumber: currentBill.sourceRowNumber }
        : {}),
      previousBillInr: previousBill.totalBillInr,
      currentBillInr: currentBill.totalBillInr,
      totalBillPctChange,
      reconciliationDeltaInr: roundTo(reconciliationDeltaInr, 4),
      linkedExhibits: [
        prevExhibit.id,
        currExhibit.id,
        billingPeriodExhibit.id,
        usageExhibit.id,
        tariffExhibit.id,
      ],
    },
  });

  const fullHistorySummary = computeFullBillHistorySummary(
    allBills && allBills.length >= 2 ? allBills : [previousBill, currentBill],
    previousBill,
    currentBill
  );

  registry.register({
    stableKey: `attribution:full-history:${currentBill.id}`,
    title: `All ${fullHistorySummary.totalMonthsCount} Bills & Meter Rate Summary`,
    sourceType: "calculation",
    value: fullHistorySummary.weightedMeterRatePerKwh,
    unit: "INR/kWh",
    billLabel: currentBill.billLabel,
    formula: `₹${fullHistorySummary.totalBillInrAllBills} / ${fullHistorySummary.totalKwhAllBills} kWh = ₹${fullHistorySummary.weightedMeterRatePerKwh}/kWh across ${fullHistorySummary.totalMonthsCount} bills (${fullHistorySummary.totalDaysCovered} days); prior ${fullHistorySummary.previousMonthsCount}-mo avg ${fullHistorySummary.previousMonthsAvgDailyKwh} kWh/day @ ₹${fullHistorySummary.previousMonthsAvgRatePerKwh}/kWh`,
    syntheticData: isSyntheticCalc,
    ...(currentBill.ingestionSource
      ? { ingestionSource: currentBill.ingestionSource }
      : {}),
    rawReference: {
      ...fullHistorySummary,
    },
  });

  return {
    previousBillLabel: previousBill.billLabel,
    currentBillLabel: currentBill.billLabel,
    previousBillDays: previousBill.billingDays,
    currentBillDays: currentBill.billingDays,
    previousTotalKwh: previousBill.totalKwh,
    currentTotalKwh: currentBill.totalKwh,
    previousDailyKwh: roundTo(prevDailyKwhExact, 2),
    currentDailyKwh: roundTo(currDailyKwhExact, 2),
    previousBillInr: previousBill.totalBillInr,
    currentBillInr: currentBill.totalBillInr,
    totalBillDifferenceInr: roundTo(totalBillDifferenceInr, 2),
    totalBillPctChange,
    dailyKwhPctChange,
    expectedKwhAtCurrentDays: roundTo(expectedKwhAtCurrentDays, 2),
    extraBillingDays,
    billingPeriodImpactKwh: roundTo(billingPeriodImpactKwh, 2),
    billingPeriodImpactInr: roundTo(billingPeriodImpactInr, 2),
    usageIncreaseImpactKwh: roundTo(usageIncreaseImpactKwh, 2),
    usageIncreaseImpactInr: roundTo(usageIncreaseImpactInr, 2),
    tariffVarianceImpactInr: roundTo(tariffVarianceImpactInr, 2),
    reconciledSumInr: roundTo(reconciledSumInr, 2),
    reconciliationDeltaInr: roundTo(reconciliationDeltaInr, 4),
    isReconciled: Math.abs(reconciliationDeltaInr) < 0.01,
    fullHistorySummary,
    exhibitIds: {
      previousBill: prevExhibit.id,
      currentBill: currExhibit.id,
      billingPeriodImpact: billingPeriodExhibit.id,
      usageIncreaseImpact: usageExhibit.id,
      tariffVarianceImpact: tariffExhibit.id,
      totalDifference: totalExhibit.id,
    },
  };
}

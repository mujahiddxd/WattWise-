import type {
  ApplianceRecord,
  DetectedAnomaly,
  HourlyConsumptionRecord,
  NormalizedBillRecord,
  OccupancyRecord,
  OperatingSchedulesFile,
} from "@/types";
import { calculateApplianceEnergy } from "./appliance-energy";
import { ExhibitRegistry } from "./exhibits";
import { calculatePercentageChange, roundTo } from "./normalization";

export interface AnomalyDetectionInput {
  normalizedBills: NormalizedBillRecord[];
  hourlyRecords: HourlyConsumptionRecord[];
  occupancyRecords: OccupancyRecord[];
  appliances: ApplianceRecord[];
  operatingSchedules: OperatingSchedulesFile;
  targetBillLabel?: string;
  registry?: ExhibitRegistry;
  thresholds?: {
    extendedBillingDaysDelta?: number;
    dailyKwhJumpPct?: number;
    overnightJumpPct?: number;
  };
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/**
 * Deterministic anomaly detector operating strictly on provided datasets.
 * Zero hardcoded room numbers or bill labels.
 */
export function detectAnomalies(input: AnomalyDetectionInput): DetectedAnomaly[] {
  const {
    normalizedBills,
    hourlyRecords,
    occupancyRecords,
    appliances,
    operatingSchedules,
    registry = new ExhibitRegistry(),
  } = input;

  if (normalizedBills.length < 2) {
    return [];
  }

  const dailyJumpThreshold = input.thresholds?.dailyKwhJumpPct ?? 10;
  const overnightJumpThreshold = input.thresholds?.overnightJumpPct ?? 25;

  const targetBill = input.targetBillLabel
    ? normalizedBills.find((b) => b.billLabel === input.targetBillLabel)
    : normalizedBills[normalizedBills.length - 1];

  if (!targetBill) {
    throw new Error(`Target bill "${input.targetBillLabel}" not found`);
  }

  const baselineBills = normalizedBills.filter((b) => b.id !== targetBill.id);
  const previousBill =
    normalizedBills[normalizedBills.findIndex((b) => b.id === targetBill.id) - 1] ??
    baselineBills[baselineBills.length - 1];

  const anomalies: DetectedAnomaly[] = [];
  const ratePerKwh = previousBill.effectiveRatePerKwh || targetBill.tariffRatePerKwh;

  // -------------------------------------------------------------------------
  // 1. Extended billing period detection (explicit rule: billingDays > 32)
  // -------------------------------------------------------------------------
  const baselineDaysAvg = mean(baselineBills.map((b) => b.billingDays));
  const daysDelta = targetBill.billingDays - previousBill.billingDays;
  if (targetBill.billingDays > 32) {
    const prevDailyExact = previousBill.totalKwh / previousBill.billingDays;
    const impactKwh = daysDelta * prevDailyExact;
    const impactInr = impactKwh * ratePerKwh;
    const pctChange =
      calculatePercentageChange(previousBill.billingDays, targetBill.billingDays) ?? 0;

    const ex = registry.register({
      stableKey: `anomaly:extended-billing:${targetBill.id}`,
      title: `Extended Billing Period (${targetBill.billingDays} vs ${previousBill.billingDays} days)`,
      sourceType: "calculation",
      value: daysDelta,
      unit: "days",
      billLabel: targetBill.billLabel,
      formula: `${targetBill.billingDays} > 32 days rule (+${daysDelta} days vs ${previousBill.billingDays}d baseline, +${pctChange}%)`,
      syntheticData: targetBill.syntheticData,
      ...(targetBill.ingestionSource
        ? { ingestionSource: targetBill.ingestionSource }
        : {}),
      rawReference: {
        rule: "billingDays > 32",
        sourceFile: targetBill.sourceFile,
        ...(targetBill.sourceRowNumber !== undefined
          ? { sourceRowNumber: targetBill.sourceRowNumber }
          : {}),
        ...(targetBill.ingestionSource
          ? { ingestionSource: targetBill.ingestionSource }
          : {}),
        billLabel: targetBill.billLabel,
        startDate: targetBill.startDate,
        endDate: targetBill.endDate,
        billingDays: targetBill.billingDays,
        previousBillingDays: previousBill.billingDays,
        baselineAvgDays: roundTo(baselineDaysAvg, 2),
        estimatedImpactKwh: roundTo(impactKwh, 2),
        estimatedImpactInr: roundTo(impactInr, 2),
      },
    });

    anomalies.push({
      id: `anom-extended-period-${targetBill.id}`,
      type: "extended_billing_period",
      title: "Extended Billing Period",
      severity: "high",
      billLabel: targetBill.billLabel,
      summary: `${targetBill.billLabel} covers ${targetBill.billingDays} days (> 32-day threshold) instead of ${previousBill.billingDays} days (+${daysDelta} extra days), explaining ₹${roundTo(impactInr, 0).toLocaleString("en-IN")} of the bill increase.`,
      measuredValue: targetBill.billingDays,
      baselineValue: previousBill.billingDays,
      unit: "days",
      pctChange,
      estimatedImpactKwh: roundTo(impactKwh, 2),
      estimatedImpactInr: roundTo(impactInr, 2),
      evidenceIds: [ex.id],
      isSubFinding: false,
      parentAttribution: "billing_period",
      investigationNote:
        "Billing duration difference alone does not indicate waste. Normalize by billing days before evaluating usage.",
      confidenceLabel: "confirmed_from_data",
    });
  }

  // -------------------------------------------------------------------------
  // 2. Normalized daily consumption elevation (vs previous month OR full multi-month baseline)
  // -------------------------------------------------------------------------
  const targetIdx = normalizedBills.findIndex((b) => b.id === targetBill.id);
  const priorBills = targetIdx > 0 ? normalizedBills.slice(0, targetIdx) : baselineBills;
  const priorTotalKwh = priorBills.reduce((s, b) => s + b.totalKwh, 0);
  const priorTotalDays = priorBills.reduce((s, b) => s + b.billingDays, 0);
  const multiMonthDailyExact =
    priorTotalDays > 0 ? priorTotalKwh / priorTotalDays : previousBill.totalKwh / previousBill.billingDays;

  const prevDailyExact = previousBill.totalKwh / previousBill.billingDays;
  const targetDailyExact = targetBill.totalKwh / targetBill.billingDays;
  const dailyPctChange = calculatePercentageChange(prevDailyExact, targetDailyExact) ?? 0;
  const multiMonthPctChange =
    priorBills.length >= 2
      ? (calculatePercentageChange(multiMonthDailyExact, targetDailyExact) ?? 0)
      : dailyPctChange;

  const useMultiMonthBaseline =
    dailyPctChange < dailyJumpThreshold && multiMonthPctChange >= dailyJumpThreshold;

  if (dailyPctChange >= dailyJumpThreshold || useMultiMonthBaseline) {
    const compareDailyExact = useMultiMonthBaseline ? multiMonthDailyExact : prevDailyExact;
    const comparePctChange = useMultiMonthBaseline ? multiMonthPctChange : dailyPctChange;
    const compareLabel = useMultiMonthBaseline
      ? `${priorBills.length}-month baseline`
      : previousBill.billLabel;
    const priorWeightedRate =
      priorTotalKwh > 0
        ? priorBills.reduce((s, b) => s + b.totalBillInr, 0) / priorTotalKwh
        : ratePerKwh;
    const appliedRate = useMultiMonthBaseline ? priorWeightedRate : ratePerKwh;
    const excessKwh = (targetDailyExact - compareDailyExact) * targetBill.billingDays;
    const excessInr = excessKwh * appliedRate;
    const ex = registry.register({
      stableKey: `anomaly:daily-consumption:${targetBill.id}`,
      title: `Elevated Daily Consumption (${roundTo(targetDailyExact, 2)} vs ${roundTo(compareDailyExact, 2)} kWh/day)`,
      sourceType: "calculation",
      value: roundTo(targetDailyExact, 2),
      unit: "kWh/day",
      billLabel: targetBill.billLabel,
      formula: `(${roundTo(targetDailyExact, 2)} - ${roundTo(compareDailyExact, 2)}) / ${roundTo(compareDailyExact, 2)} × 100 = +${comparePctChange}% vs ${compareLabel}`,
      syntheticData: targetBill.syntheticData,
      ...(targetBill.ingestionSource
        ? { ingestionSource: targetBill.ingestionSource }
        : {}),
      rawReference: {
        sourceFile: targetBill.sourceFile,
        ...(targetBill.sourceRowNumber !== undefined
          ? { sourceRowNumber: targetBill.sourceRowNumber }
          : {}),
        ...(targetBill.ingestionSource
          ? { ingestionSource: targetBill.ingestionSource }
          : {}),
        previousBillLabel: compareLabel,
        previousDailyKwh: roundTo(compareDailyExact, 2),
        multiMonthBaselineDailyKwh: roundTo(multiMonthDailyExact, 2),
        currentBillLabel: targetBill.billLabel,
        currentDailyKwh: roundTo(targetDailyExact, 2),
        excessKwh: roundTo(excessKwh, 2),
        excessInr: roundTo(excessInr, 2),
      },
    });

    const multiMonthNote =
      priorBills.length >= 2 && !useMultiMonthBaseline
        ? ` (${priorBills.length}-month avg: ${roundTo(multiMonthDailyExact, 2)} kWh/day)`
        : "";

    anomalies.push({
      id: `anom-daily-consumption-${targetBill.id}`,
      type: "elevated_daily_consumption",
      title: "Elevated Normalized Daily Consumption",
      severity: "critical",
      billLabel: targetBill.billLabel,
      summary: `After normalizing for billing days, daily usage jumped from ${roundTo(compareDailyExact, 2)} to ${roundTo(targetDailyExact, 2)} kWh/day (+${comparePctChange}% vs ${compareLabel}${multiMonthNote}), adding ₹${roundTo(excessInr, 0).toLocaleString("en-IN")}.`,
      measuredValue: roundTo(targetDailyExact, 2),
      baselineValue: roundTo(compareDailyExact, 2),
      unit: "kWh/day",
      pctChange: comparePctChange,
      estimatedImpactKwh: roundTo(excessKwh, 2),
      estimatedImpactInr: roundTo(excessInr, 2),
      evidenceIds: [ex.id],
      isSubFinding: false,
      parentAttribution: "usage_increase",
      investigationNote:
        "Higher daily consumption signals a pattern worth investigating — inspect overnight loads and occupancy schedules rather than assuming equipment failure.",
      confidenceLabel: "confirmed_from_data",
    });
  }

  // -------------------------------------------------------------------------
  // 3. Overnight base-load spike (00:00–05:00 buckets: hour 0..5 > baseline * 1.25)
  // Sub-finding explaining the ₹6,000 daily-usage increase (never added on top of total delta).
  // -------------------------------------------------------------------------
  const overnightByBill = new Map<string, { sumKwh: number; dates: Set<string> }>();
  for (const row of hourlyRecords) {
    if (row.hour > 5) continue;
    const entry = overnightByBill.get(row.billLabel) ?? { sumKwh: 0, dates: new Set<string>() };
    entry.sumKwh += row.kwh;
    entry.dates.add(row.date);
    overnightByBill.set(row.billLabel, entry);
  }

  const targetOvernight = overnightByBill.get(targetBill.billLabel);
  const baselineOvernightRates = baselineBills
    .map((b) => {
      const e = overnightByBill.get(b.billLabel);
      return e && e.dates.size > 0 ? e.sumKwh / e.dates.size : null;
    })
    .filter((v): v is number => v !== null);

  if (targetOvernight && targetOvernight.dates.size > 0 && baselineOvernightRates.length > 0) {
    const targetOvernightDaily = targetOvernight.sumKwh / targetOvernight.dates.size;
    const baselineOvernightDaily = mean(baselineOvernightRates);
    const overnightPctChange =
      calculatePercentageChange(baselineOvernightDaily, targetOvernightDaily) ?? 0;

    if (targetOvernightDaily > baselineOvernightDaily * (1 + overnightJumpThreshold / 100)) {
      const extraOvernightDailyKwh = targetOvernightDaily - baselineOvernightDaily;
      const extraOvernightPeriodKwh = extraOvernightDailyKwh * targetBill.billingDays;
      const extraOvernightInr = extraOvernightPeriodKwh * ratePerKwh;

      const ex = registry.register({
        stableKey: `anomaly:overnight-baseload:${targetBill.id}`,
        title: `Overnight Base-Load Jump (00:00–05:00 window)`,
        sourceType: "hourly_pattern",
        value: roundTo(targetOvernightDaily, 2),
        unit: "kWh/night",
        billLabel: targetBill.billLabel,
        formula: `${roundTo(targetOvernightDaily, 2)} > ${roundTo(baselineOvernightDaily, 2)} × 1.25 (+${overnightPctChange}%)`,
        syntheticData: true,
        rawReference: {
          rule: "00:00–05:00 avg kWh > baseline * 1.25",
          sourceFile: "data/hotel/hourly-consumption.csv",
          hoursAnalyzed: "00:00–05:00 (hourly buckets 0–5)",
          baselineAvgOvernightKwhPerDay: roundTo(baselineOvernightDaily, 2),
          targetOvernightKwhPerDay: roundTo(targetOvernightDaily, 2),
          targetOvernightDays: targetOvernight.dates.size,
          extraOvernightPeriodKwh: roundTo(extraOvernightPeriodKwh, 2),
          extraOvernightInr: roundTo(extraOvernightInr, 2),
          attributionNote: "Sub-finding explaining the daily-usage increase; do NOT add on top of total bill delta.",
        },
      });

      anomalies.push({
        id: `anom-overnight-baseload-${targetBill.id}`,
        type: "overnight_baseload_jump",
        title: "Increased Overnight Base-Load Consumption",
        severity: "critical",
        billLabel: targetBill.billLabel,
        summary: `Overnight usage (00:00–05:00) surged from ${roundTo(baselineOvernightDaily, 2)} to ${roundTo(targetOvernightDaily, 2)} kWh/day (+${overnightPctChange}%, >1.25× baseline). Sub-finding explaining the daily-usage increase.`,
        measuredValue: roundTo(targetOvernightDaily, 2),
        baselineValue: roundTo(baselineOvernightDaily, 2),
        unit: "kWh/day",
        pctChange: overnightPctChange,
        estimatedImpactKwh: roundTo(extraOvernightPeriodKwh, 2),
        estimatedImpactInr: roundTo(extraOvernightInr, 2),
        evidenceIds: [ex.id],
        isSubFinding: true,
        parentAttribution: "usage_increase",
        investigationNote:
          "Sub-finding explaining higher daily usage (never summed on top of the total bill delta). Recommend physical inspection of overnight corridor lights, fans, and unattended cooling.",
        confidenceLabel: "confirmed_from_data",
      });
    }
  }

  // -------------------------------------------------------------------------
  // 4. ACs operating in unoccupied rooms (explicit rule: !occupied && acHours > 1)
  // Sub-finding explaining the ₹6,000 daily-usage increase (never added on top of total delta).
  // -------------------------------------------------------------------------
  const targetOccupancy = occupancyRecords.find((o) => o.billLabel === targetBill.billLabel);
  const targetScheduleMonth = operatingSchedules.months[targetBill.billLabel];

  if (targetOccupancy && targetScheduleMonth) {
    const appMap = new Map(appliances.map((a) => [a.id, a]));
    const flaggedRooms: string[] = [];
    const flaggedApplianceIds: string[] = [];
    let totalDailyWasteKwh = 0;

    for (const sched of targetScheduleMonth.schedules) {
      const app = appMap.get(sched.applianceId);
      if (!app || app.type !== "ac" || !app.roomNumber) continue;
      const roomOcc = targetOccupancy.roomOccupancy[app.roomNumber];
      if (!roomOcc || roomOcc.occupied !== false) continue;
      if (sched.dailyOperatingHours <= 1) continue;

      const dailyKwh = calculateApplianceEnergy(
        app.avgOperatingPowerWatts,
        sched.dailyOperatingHours,
        1
      );
      totalDailyWasteKwh += dailyKwh;
      flaggedRooms.push(app.roomNumber);
      flaggedApplianceIds.push(app.id);
    }

    if (flaggedRooms.length > 0 && totalDailyWasteKwh > 0) {
      const uniqueRooms = Array.from(new Set(flaggedRooms)).sort();
      const periodWasteKwh = totalDailyWasteKwh * targetBill.billingDays;
      const periodWasteInr = periodWasteKwh * ratePerKwh;

      const ex = registry.register({
        stableKey: `anomaly:unoccupied-ac:${targetBill.id}`,
        title: `AC Operation in Unoccupied Rooms (${uniqueRooms.join(", ")})`,
        sourceType: "hourly_pattern",
        value: roundTo(periodWasteInr, 2),
        unit: "INR",
        billLabel: targetBill.billLabel,
        formula: `${roundTo(totalDailyWasteKwh, 2)} kWh/day × ${targetBill.billingDays} days × ₹${roundTo(ratePerKwh, 2)}/kWh = ₹${roundTo(periodWasteInr, 2)}`,
        syntheticData: true,
        rawReference: {
          rule: "room.occupied === false && room.acHours > 1",
          sourceFiles: [
            "data/hotel/occupancy.json",
            "data/hotel/appliances.json",
            "data/hotel/operating-schedules.json",
          ],
          roomNumbers: uniqueRooms,
          applianceIds: flaggedApplianceIds,
          dailyWasteKwh: roundTo(totalDailyWasteKwh, 2),
          periodWasteKwh: roundTo(periodWasteKwh, 2),
          periodWasteInr: roundTo(periodWasteInr, 2),
          attributionNote: "Sub-finding explaining the daily-usage increase; do NOT add on top of total bill delta.",
        },
      });

      anomalies.push({
        id: `anom-unoccupied-ac-${targetBill.id}`,
        type: "unoccupied_ac_operation",
        title: "ACs Operating in Unoccupied Rooms",
        severity: "critical",
        billLabel: targetBill.billLabel,
        summary: `${uniqueRooms.length} unoccupied rooms (${uniqueRooms.join(", ")}) ran ACs >1 hr/day for ${roundTo(totalDailyWasteKwh, 2)} kWh/day (${roundTo(periodWasteKwh, 2)} kWh / ₹${roundTo(periodWasteInr, 0).toLocaleString("en-IN")} over ${targetBill.billingDays} days). Sub-finding explaining the daily-usage increase.`,
        measuredValue: roundTo(totalDailyWasteKwh, 2),
        baselineValue: 0,
        unit: "kWh/day",
        pctChange: 100,
        estimatedImpactKwh: roundTo(periodWasteKwh, 2),
        estimatedImpactInr: roundTo(periodWasteInr, 2),
        affectedRoomNumbers: uniqueRooms,
        affectedApplianceIds: flaggedApplianceIds,
        evidenceIds: [ex.id],
        isSubFinding: true,
        parentAttribution: "usage_increase",
        investigationNote:
          "Sub-finding explaining higher daily usage (never summed on top of the total bill delta). Supported by modelled synthetic records; physical inspection recommended.",
        confidenceLabel: "supported_by_synthetic_records",
      });
    }
  }

  return anomalies;
}

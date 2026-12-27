import type { ConservationAction, NormalizedBillRecord } from "@/types";
import { roundTo } from "./normalization";

/**
 * All-India grid weighted average emission factor from the Central Electricity
 * Authority (CEA) CO₂ Baseline Database (Version 22.0, August 2026 — FY 2025-26).
 * Editable assumption; FY 2024-25 was 0.710 kg CO₂/kWh.
 */
export const DEFAULT_CEA_EMISSION_FACTOR_KG_PER_KWH = 0.675;
export const CEA_SOURCE_LABEL = "CEA CO₂ Baseline Database v22.0 (FY 2025–26)";
export const BEE_BUILDINGS_URL =
  "https://beeindia.gov.in/show_content.php?level=1&lid=5&ls_id=111";

export type ConservationTagKey =
  | "zero_cost_habit"
  | "schedule_fix"
  | "bee_upgrade"
  | "peak_shift";

export interface CarbonImpactEstimate {
  kwh: number;
  emissionFactorKgPerKwh: number;
  kgCo2: number;
  tonnesCo2: number;
}

export function estimateCarbonImpact(
  kwh: number,
  emissionFactorKgPerKwh = DEFAULT_CEA_EMISSION_FACTOR_KG_PER_KWH
): CarbonImpactEstimate {
  const safeKwh = Math.max(0, Number.isFinite(kwh) ? kwh : 0);
  const safeFactor = Math.max(
    0,
    Math.min(2, Number.isFinite(emissionFactorKgPerKwh) ? emissionFactorKgPerKwh : DEFAULT_CEA_EMISSION_FACTOR_KG_PER_KWH)
  );
  const kgCo2 = roundTo(safeKwh * safeFactor, 1);
  const tonnesCo2 = roundTo(kgCo2 / 1000, 3);
  return {
    kwh: roundTo(safeKwh, 2),
    emissionFactorKgPerKwh: safeFactor,
    kgCo2,
    tonnesCo2,
  };
}

export function classifyConservationTag(action: ConservationAction): ConservationTagKey {
  const idLower = action.id.toLowerCase();
  const titleLower = action.title.toLowerCase();
  if (idLower.includes("peak") || titleLower.includes("sanctioned") || titleLower.includes("stagger")) {
    return "peak_shift";
  }
  if (action.category === "appliance_replacement" || titleLower.includes("bldc") || titleLower.includes("star")) {
    return "bee_upgrade";
  }
  if (action.category === "schedule_optimization" || idLower.includes("schedule") || idLower.includes("setpoint")) {
    return "schedule_fix";
  }
  return "zero_cost_habit";
}

export interface NextBillVerificationResult {
  baselineBillLabel: string;
  verificationBillLabel: string;
  baselineDays: number;
  verificationDays: number;
  baselineDailyKwh: number;
  measuredDailyKwh: number;
  measuredDeltaDailyKwh: number;
  measuredDeltaPct: number;
  measuredMonthlyEquivalentKwhReduction: number;
  projectedMonthlyKwhReduction: number;
  projectedDailyKwhReduction: number;
  avoidedKgCo2Per30d: number;
  status: "reduced" | "increased" | "unchanged";
  label: "MEASURED_POST_BILL_COMPARISON";
}

/**
 * Compares two normalized bills (baseline vs subsequent post-action bill) on a
 * strict kWh/day basis so different billing-cycle lengths never distort results.
 * Never claims savings until the subsequent bill shows a normalized reduction.
 */
export function computeNextBillVerification(params: {
  baselineBill: NormalizedBillRecord;
  verificationBill: NormalizedBillRecord;
  projectedMonthlyKwhReduction: number;
  emissionFactorKgPerKwh?: number;
}): NextBillVerificationResult {
  const {
    baselineBill,
    verificationBill,
    projectedMonthlyKwhReduction,
    emissionFactorKgPerKwh = DEFAULT_CEA_EMISSION_FACTOR_KG_PER_KWH,
  } = params;

  const baselineDaily = baselineBill.totalKwh / baselineBill.billingDays;
  const measuredDaily = verificationBill.totalKwh / verificationBill.billingDays;
  const deltaDaily = measuredDaily - baselineDaily; // negative = reduction
  const deltaPct = baselineDaily > 0 ? (deltaDaily / baselineDaily) * 100 : 0;
  const monthlyEqReduction = roundTo(-deltaDaily * 30, 1);
  const projectedDailyReduction = roundTo(Math.max(0, projectedMonthlyKwhReduction) / 30, 2);

  let status: NextBillVerificationResult["status"] = "unchanged";
  if (deltaDaily < -0.1) status = "reduced";
  else if (deltaDaily > 0.1) status = "increased";

  const avoidedCo2 =
    monthlyEqReduction > 0
      ? estimateCarbonImpact(monthlyEqReduction, emissionFactorKgPerKwh).kgCo2
      : 0;

  return {
    baselineBillLabel: baselineBill.billLabel,
    verificationBillLabel: verificationBill.billLabel,
    baselineDays: baselineBill.billingDays,
    verificationDays: verificationBill.billingDays,
    baselineDailyKwh: roundTo(baselineDaily, 2),
    measuredDailyKwh: roundTo(measuredDaily, 2),
    measuredDeltaDailyKwh: roundTo(deltaDaily, 2),
    measuredDeltaPct: roundTo(deltaPct, 2),
    measuredMonthlyEquivalentKwhReduction: monthlyEqReduction,
    projectedMonthlyKwhReduction: roundTo(Math.max(0, projectedMonthlyKwhReduction), 1),
    projectedDailyKwhReduction: projectedDailyReduction,
    avoidedKgCo2Per30d: avoidedCo2,
    status,
    label: "MEASURED_POST_BILL_COMPARISON",
  };
}

import { roundTo } from "./normalization";

export interface PaybackResult {
  investmentCostInr: number;
  monthlySavingsInr: number;
  paybackMonths: number | null;
  recoversInvestment: boolean;
  statusMessage: string;
}

/**
 * Investment payback calculator (PLAN.md Section 14).
 * When savings are <= 0, clearly reports that investment does not recover.
 */
export function calculatePayback(
  investmentCostInr: number,
  monthlySavingsInr: number
): PaybackResult {
  if (investmentCostInr < 0) {
    throw new Error("Investment cost cannot be negative");
  }
  if (investmentCostInr === 0) {
    return {
      investmentCostInr: 0,
      monthlySavingsInr: roundTo(monthlySavingsInr, 2),
      paybackMonths: 0,
      recoversInvestment: monthlySavingsInr >= 0,
      statusMessage: "Immediate (₹0 upfront investment)",
    };
  }
  if (monthlySavingsInr <= 0) {
    return {
      investmentCostInr: roundTo(investmentCostInr, 2),
      monthlySavingsInr: roundTo(monthlySavingsInr, 2),
      paybackMonths: null,
      recoversInvestment: false,
      statusMessage:
        "Does not recover investment through estimated electricity savings at current assumptions.",
    };
  }

  const paybackMonths = roundTo(investmentCostInr / monthlySavingsInr, 2);
  return {
    investmentCostInr: roundTo(investmentCostInr, 2),
    monthlySavingsInr: roundTo(monthlySavingsInr, 2),
    paybackMonths,
    recoversInvestment: true,
    statusMessage: `Estimated payback: ${paybackMonths} months`,
  };
}

export interface SavingsCalculationResult {
  baselineKwh: number;
  projectedKwh: number;
  estimatedKwhSavings: number;
  baselineCostInr: number;
  projectedCostInr: number;
  estimatedMonthlySavingsInr: number;
  estimatedAnnualSavingsInr: number;
  label: "ESTIMATED_PROJECTION";
  assumptionNote: string;
}

/**
 * Calculate projected savings while preventing negative projected consumption.
 * Outputs are always tagged ESTIMATED_PROJECTION (never measured reductions).
 */
export function calculateSavings(
  baselineKwh: number,
  proposedKwh: number,
  ratePerKwh = 10,
  assumptionNote = "Projection based on editable assumptions. Not a measured or guaranteed reduction."
): SavingsCalculationResult {
  if (baselineKwh < 0) {
    throw new Error("Baseline consumption cannot be negative");
  }
  if (proposedKwh < 0) {
    throw new Error("Projected consumption cannot be negative");
  }
  if (ratePerKwh < 0) {
    throw new Error("Electricity rate cannot be negative");
  }

  const baselineCost = roundTo(baselineKwh * ratePerKwh, 2);
  const projectedCost = roundTo(proposedKwh * ratePerKwh, 2);
  const kwhSavings = roundTo(baselineKwh - proposedKwh, 2);
  const monthlySavingsInr = roundTo(baselineCost - projectedCost, 2);

  return {
    baselineKwh: roundTo(baselineKwh, 2),
    projectedKwh: roundTo(proposedKwh, 2),
    estimatedKwhSavings: kwhSavings,
    baselineCostInr: baselineCost,
    projectedCostInr: projectedCost,
    estimatedMonthlySavingsInr: monthlySavingsInr,
    estimatedAnnualSavingsInr: roundTo(monthlySavingsInr * 12, 2),
    label: "ESTIMATED_PROJECTION",
    assumptionNote,
  };
}

/**
 * Editable BEE AC setpoint modeling helper:
 * Raising setpoint by +1°C toward 24°C is modeled as ~6% cooling load reduction
 * (default pctPerDegree = 6, editable by user — never guaranteed).
 */
export function calculateAcSetpointSavings(
  baselineAcKwh: number,
  setpointIncreaseCelsius: number,
  pctPerDegree = 6
): { projectedAcKwh: number; estimatedReductionKwh: number; reductionPct: number } {
  if (baselineAcKwh < 0) {
    throw new Error("Baseline AC kWh cannot be negative");
  }
  const rawPct = setpointIncreaseCelsius * pctPerDegree;
  // Cap maximum modeled reduction at 40% to keep projections physically sensible
  const clampedPct = Math.max(-30, Math.min(40, rawPct));
  const projectedAcKwh = Math.max(0, baselineAcKwh * (1 - clampedPct / 100));
  return {
    projectedAcKwh: roundTo(projectedAcKwh, 2),
    estimatedReductionKwh: roundTo(baselineAcKwh - projectedAcKwh, 2),
    reductionPct: roundTo(clampedPct, 2),
  };
}

import type {
  ApplianceComparisonResult,
  ApplianceRecord,
  ReplacementOption,
} from "@/types";
import { roundTo } from "./normalization";
import { calculatePayback } from "./savings";

/**
 * Core appliance consumption formula (PLAN.md Section 8.4):
 * kWh = (Average Power in Watts * Operating Hours) / 1000 * days
 */
export function calculateApplianceEnergy(
  avgPowerWatts: number,
  operatingHoursPerDay: number,
  days = 1
): number {
  if (!Number.isFinite(avgPowerWatts) || avgPowerWatts < 0) {
    throw new Error(`Invalid appliance wattage: ${avgPowerWatts}`);
  }
  if (!Number.isFinite(operatingHoursPerDay) || operatingHoursPerDay < 0 || operatingHoursPerDay > 24) {
    throw new Error(
      `Invalid operating duration (${operatingHoursPerDay} hrs/day). Must be between 0 and 24.`
    );
  }
  if (!Number.isFinite(days) || days < 0) {
    throw new Error(`Invalid duration days: ${days}`);
  }
  return (avgPowerWatts * operatingHoursPerDay * days) / 1000;
}

export interface ApplianceValidationResult {
  valid: boolean;
  duplicateIds: string[];
}

/**
 * Reject duplicate appliance IDs so inventory totals are never double-counted.
 */
export function validateUniqueAppliances(
  appliances: ApplianceRecord[]
): ApplianceValidationResult {
  const seen = new Set<string>();
  const duplicates = new Set<string>();

  for (const app of appliances) {
    if (seen.has(app.id)) {
      duplicates.add(app.id);
    } else {
      seen.add(app.id);
    }
  }

  return {
    valid: duplicates.size === 0,
    duplicateIds: Array.from(duplicates),
  };
}

/**
 * Compare an existing appliance against a replacement alternative with transparent
 * synthetic wattage and editable tariff assumptions.
 */
export function compareApplianceAlternative(
  existing: Pick<ApplianceRecord, "brand" | "energyRating" | "avgOperatingPowerWatts">,
  dailyHours: number,
  alternative: ReplacementOption,
  ratePerKwh = 10,
  daysPerMonth = 30
): ApplianceComparisonResult {
  if (ratePerKwh < 0) {
    throw new Error("Electricity rate cannot be negative");
  }

  const existingMonthlyKwh = roundTo(
    calculateApplianceEnergy(existing.avgOperatingPowerWatts, dailyHours, daysPerMonth),
    2
  );
  const existingAnnualKwh = roundTo(existingMonthlyKwh * 12, 2);
  const existingMonthlyCost = roundTo(existingMonthlyKwh * ratePerKwh, 2);
  const existingAnnualCost = roundTo(existingMonthlyCost * 12, 2);

  const altMonthlyKwh = roundTo(
    calculateApplianceEnergy(alternative.avgOperatingPowerWatts, dailyHours, daysPerMonth),
    2
  );
  const altAnnualKwh = roundTo(altMonthlyKwh * 12, 2);
  const altMonthlyCost = roundTo(altMonthlyKwh * ratePerKwh, 2);
  const altAnnualCost = roundTo(altMonthlyCost * 12, 2);

  const monthlyKwhSavings = roundTo(existingMonthlyKwh - altMonthlyKwh, 2);
  const annualKwhSavings = roundTo(existingAnnualKwh - altAnnualKwh, 2);
  const monthlyCostSavings = roundTo(existingMonthlyCost - altMonthlyCost, 2);
  const annualCostSavings = roundTo(existingAnnualCost - altAnnualCost, 2);

  const payback = calculatePayback(alternative.estimatedInvestmentInr, monthlyCostSavings);

  return {
    existing: {
      brand: existing.brand,
      energyRating: existing.energyRating,
      avgPowerWatts: existing.avgOperatingPowerWatts,
      dailyHours,
      monthlyKwh: existingMonthlyKwh,
      annualKwh: existingAnnualKwh,
      monthlyCostInr: existingMonthlyCost,
      annualCostInr: existingAnnualCost,
    },
    alternative: {
      optionId: alternative.id,
      brand: alternative.brand,
      modelLabel: alternative.modelLabel,
      energyRating: alternative.energyRating,
      avgPowerWatts: alternative.avgOperatingPowerWatts,
      dailyHours,
      monthlyKwh: altMonthlyKwh,
      annualKwh: altAnnualKwh,
      monthlyCostInr: altMonthlyCost,
      annualCostInr: altAnnualCost,
      investmentInr: alternative.estimatedInvestmentInr,
    },
    projectedMonthlyKwhSavings: monthlyKwhSavings,
    projectedAnnualKwhSavings: annualKwhSavings,
    projectedMonthlyCostSavingsInr: monthlyCostSavings,
    projectedAnnualCostSavingsInr: annualCostSavings,
    paybackMonths: payback.paybackMonths,
    recoversInvestment: payback.recoversInvestment,
    label: "ESTIMATED_PROJECTION",
    assumptionNote:
      "Projected comparison based on synthetic average wattage specs and ₹" +
      ratePerKwh +
      "/kWh over " +
      daysPerMonth +
      " days/month. Brand and star ratings alone do not guarantee real-world savings.",
  };
}

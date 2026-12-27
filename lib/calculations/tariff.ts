import type { NormalizedBillRecord, TariffBreakdown, TariffConfig } from "@/types";
import { roundTo } from "./normalization";

/**
 * Default editable flat demo tariff matching PLAN.md Section 7 (₹10/kWh).
 * Clearly marked as an editable assumption — never universal to Mumbai.
 */
export const DEFAULT_DEMO_TARIFF: TariffConfig = {
  mode: "flat_demo",
  flatRatePerKwh: 10,
  energyChargePerKwh: 7.45,
  fixedChargePerCycleInr: 1200,
  fuelAdjustmentChargePerKwh: 0.75,
  electricityDutyPercent: 16,
  tariffLabel: "Editable Demo Flat Rate (₹10/kWh)",
  isEditableAssumption: true,
};

/**
 * Optional itemized tariff template showing how Energy Charge, Fixed Charge,
 * FAC, and Electricity Duty combine. Values are illustrative editable inputs,
 * NOT claimed as a universal Mumbai DISCOM tariff.
 */
export const EDITABLE_ITEMIZED_TARIFF_TEMPLATE: TariffConfig = {
  mode: "itemized",
  flatRatePerKwh: 10,
  energyChargePerKwh: 7.45,
  fixedChargePerCycleInr: 1200,
  fuelAdjustmentChargePerKwh: 0.75,
  electricityDutyPercent: 16,
  tariffLabel: "Editable Itemized Commercial LT Template (Illustrative)",
  isEditableAssumption: true,
};

/**
 * Estimate electricity bill using either flat demo rate or configurable itemized
 * components (Energy Charge + Fixed Charge + FAC + Electricity Duty).
 */
export function calculateBill(
  totalKwh: number,
  billingDays = 30,
  config: TariffConfig = DEFAULT_DEMO_TARIFF
): TariffBreakdown {
  if (totalKwh < 0) {
    throw new Error("Total kWh cannot be negative");
  }
  if (billingDays <= 0) {
    throw new Error("Billing days must be greater than 0");
  }

  if (config.mode === "flat_demo") {
    if (config.flatRatePerKwh < 0) {
      throw new Error("Flat tariff rate cannot be negative");
    }
    const energyChargeInr = roundTo(totalKwh * config.flatRatePerKwh, 2);
    return {
      mode: "flat_demo",
      tariffLabel: config.tariffLabel,
      billingDays,
      totalKwh: roundTo(totalKwh, 2),
      energyChargeInr,
      fixedChargeInr: 0,
      fuelAdjustmentChargeInr: 0,
      electricityDutyInr: 0,
      totalBillInr: energyChargeInr,
      effectiveRatePerKwh:
        totalKwh > 0 ? roundTo(energyChargeInr / totalKwh, 4) : config.flatRatePerKwh,
      assumptionsNote:
        "Flat editable demo assumption (₹" +
        config.flatRatePerKwh +
        "/kWh). Switch to itemized mode to configure Energy Charge, Fixed Charge, FAC, and Electricity Duty. Not universal across Mumbai DISCOMs.",
    };
  }

  if (
    config.energyChargePerKwh < 0 ||
    config.fixedChargePerCycleInr < 0 ||
    config.fuelAdjustmentChargePerKwh < 0 ||
    config.electricityDutyPercent < 0
  ) {
    throw new Error("Tariff components cannot be negative");
  }

  const energyChargeInr = roundTo(totalKwh * config.energyChargePerKwh, 2);
  // Prorate fixed charge transparently relative to a standard 30-day cycle
  const fixedChargeInr = roundTo(config.fixedChargePerCycleInr * (billingDays / 30), 2);
  const fuelAdjustmentChargeInr = roundTo(totalKwh * config.fuelAdjustmentChargePerKwh, 2);
  const taxableSubtotal = energyChargeInr + fuelAdjustmentChargeInr + fixedChargeInr;
  const electricityDutyInr = roundTo(taxableSubtotal * (config.electricityDutyPercent / 100), 2);
  const totalBillInr = roundTo(taxableSubtotal + electricityDutyInr, 2);

  return {
    mode: "itemized",
    tariffLabel: config.tariffLabel,
    billingDays,
    totalKwh: roundTo(totalKwh, 2),
    energyChargeInr,
    fixedChargeInr,
    fuelAdjustmentChargeInr,
    electricityDutyInr,
    totalBillInr,
    effectiveRatePerKwh: totalKwh > 0 ? roundTo(totalBillInr / totalKwh, 4) : 0,
    assumptionsNote:
      "Itemized tariff breakdown using editable illustrative rates. Fixed charge is prorated across billingDays / 30. Actual utility bills vary by DISCOM, consumer category, slab, and tariff order.",
  };
}

/**
 * Computes the kWh-weighted effective meter rate (INR/kWh) across ALL bills
 * in a dataset so multi-month price variations & previous-month bills contribute.
 */
export function computeWeightedMeterRatePerKwh(
  bills: ReadonlyArray<NormalizedBillRecord>
): number | null {
  if (bills.length === 0) return null;
  const totalKwh = bills.reduce((sum, b) => sum + b.totalKwh, 0);
  const totalBillInr = bills.reduce((sum, b) => sum + b.totalBillInr, 0);
  if (totalKwh > 0) {
    return roundTo(totalBillInr / totalKwh, 4);
  }
  const printedRates = bills
    .map((b) => b.effectiveRatePerKwh || b.tariffRatePerKwh)
    .filter((r) => r > 0);
  if (printedRates.length === 0) return null;
  return roundTo(
    printedRates.reduce((s, r) => s + r, 0) / printedRates.length,
    4
  );
}

/**
 * Derives an editable TariffConfig from ALL bills in the uploaded/active dataset
 * (weighted meter rate across all months plus actual fixed charge & duty when present).
 */
export function deriveTariffConfigFromBills(
  bills: ReadonlyArray<NormalizedBillRecord>,
  fallbackConfig: TariffConfig = DEFAULT_DEMO_TARIFF
): TariffConfig {
  const weightedRate = computeWeightedMeterRatePerKwh(bills);
  if (!weightedRate || weightedRate <= 0) {
    return fallbackConfig;
  }

  const itemizedBills = bills.filter(
    (b) =>
      b.totalKwh > 0 &&
      (b.fixedChargeInr !== undefined || b.electricityDutyInr !== undefined)
  );

  if (itemizedBills.length > 0) {
    const fixedCycleAvg = roundTo(
      itemizedBills.reduce(
        (sum, b) => sum + (b.fixedChargeInr ?? 0) * (30 / Math.max(1, b.billingDays)),
        0
      ) / itemizedBills.length,
      2
    );
    const kwhSum = itemizedBills.reduce((s, b) => s + b.totalKwh, 0);
    const netEnergyInrSum = itemizedBills.reduce(
      (s, b) =>
        s +
        Math.max(
          0,
          b.totalBillInr - (b.fixedChargeInr ?? 0) - (b.electricityDutyInr ?? 0)
        ),
      0
    );
    const preDutySum = itemizedBills.reduce(
      (s, b) => s + Math.max(1, b.totalBillInr - (b.electricityDutyInr ?? 0)),
      0
    );
    const dutySum = itemizedBills.reduce(
      (s, b) => s + (b.electricityDutyInr ?? 0),
      0
    );
    const energyRate = kwhSum > 0 ? roundTo(netEnergyInrSum / kwhSum, 2) : roundTo(weightedRate, 2);
    const dutyPct = dutySum > 0 ? roundTo((dutySum / preDutySum) * 100, 1) : 0;

    return {
      mode: "itemized",
      flatRatePerKwh: roundTo(weightedRate, 2),
      energyChargePerKwh: energyRate,
      fixedChargePerCycleInr: fixedCycleAvg,
      fuelAdjustmentChargePerKwh: 0,
      electricityDutyPercent: dutyPct,
      tariffLabel: `Derived from ${bills.length} Bill(s) (Energy ₹${energyRate}/kWh + Fixed + Duty)`,
      isEditableAssumption: true,
    };
  }

  return {
    ...fallbackConfig,
    mode: "flat_demo",
    flatRatePerKwh: roundTo(weightedRate, 2),
    tariffLabel: `Derived from ${bills.length} Bill(s) Meter Rate (₹${roundTo(weightedRate, 2)}/kWh, editable)`,
    isEditableAssumption: true,
  };
}

/**
 * Resolves the single active INR/kWh rate shared across Overview, Investigation,
 * Digital Twin, Savings Lab, and Audit Report.
 */
export function resolveActiveRatePerKwh(params: {
  tariffConfig: TariffConfig;
  currentTariffBreakdown?: TariffBreakdown | null;
  latestBill?: NormalizedBillRecord | null;
  bills?: ReadonlyArray<NormalizedBillRecord>;
}): number {
  const { tariffConfig, currentTariffBreakdown, latestBill, bills } = params;
  if (
    tariffConfig.mode === "itemized" &&
    currentTariffBreakdown &&
    currentTariffBreakdown.effectiveRatePerKwh > 0
  ) {
    return currentTariffBreakdown.effectiveRatePerKwh;
  }
  if (tariffConfig.flatRatePerKwh > 0) {
    return tariffConfig.flatRatePerKwh;
  }
  if (bills && bills.length > 0) {
    const weighted = computeWeightedMeterRatePerKwh(bills);
    if (weighted && weighted > 0) return weighted;
  }
  if (latestBill && latestBill.effectiveRatePerKwh > 0) {
    return latestBill.effectiveRatePerKwh;
  }
  return DEFAULT_DEMO_TARIFF.flatRatePerKwh;
}

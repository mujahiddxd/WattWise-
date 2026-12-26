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
 * Resolves the single active INR/kWh rate shared across Overview, Investigation,
 * Digital Twin, Savings Lab, and Audit Report.
 */
export function resolveActiveRatePerKwh(params: {
  tariffConfig: TariffConfig;
  currentTariffBreakdown?: TariffBreakdown | null;
  latestBill?: NormalizedBillRecord | null;
}): number {
  const { tariffConfig, currentTariffBreakdown, latestBill } = params;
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
  if (latestBill && latestBill.effectiveRatePerKwh > 0) {
    return latestBill.effectiveRatePerKwh;
  }
  return DEFAULT_DEMO_TARIFF.flatRatePerKwh;
}

import { describe, expect, it } from "vitest";
import {
  DEFAULT_DEMO_TARIFF,
  EDITABLE_ITEMIZED_TARIFF_TEMPLATE,
  calculateAcSetpointSavings,
  calculateApplianceEnergy,
  calculateAttribution,
  calculateBill,
  calculateDailyCost,
  calculateInclusiveDays,
  calculatePayback,
  calculatePercentageChange,
  calculateSavings,
  compareApplianceAlternative,
  computeWeightedMeterRatePerKwh,
  deriveTariffConfigFromBills,
  normalizeAllBills,
  normalizeConsumption,
  runClientInvestigationEngine,
  validateBillingPeriods,
  validateUniqueAppliances,
} from "@/lib/calculations";
import type { ApplianceRecord, BillRecord, ReplacementOption } from "@/types";

describe("Electricity calculation engine unit tests", () => {
  it("calculates inclusive billing days and validates overlaps / invalid dates", () => {
    expect(calculateInclusiveDays("2026-07-01", "2026-07-30")).toBe(30);
    expect(calculateInclusiveDays("2026-07-31", "2026-09-04")).toBe(36);
    expect(() => calculateInclusiveDays("2026-08-10", "2026-08-01")).toThrow();

    const overlapping: BillRecord[] = [
      {
        id: "b1",
        billLabel: "M1",
        startDate: "2026-01-01",
        endDate: "2026-01-31",
        billingDays: 31,
        totalKwh: 1000,
        totalBillInr: 10000,
        tariffRatePerKwh: 10,
        tariffCategory: "Demo",
        syntheticData: true,
        sourceFile: "test.csv",
      },
      {
        id: "b2",
        billLabel: "M2",
        startDate: "2026-01-31",
        endDate: "2026-02-28",
        billingDays: 29,
        totalKwh: 1000,
        totalBillInr: 10000,
        tariffRatePerKwh: 10,
        tariffCategory: "Demo",
        syntheticData: true,
        sourceFile: "test.csv",
      },
    ];
    const check = validateBillingPeriods(overlapping);
    expect(check.valid).toBe(false);
    expect(check.overlappingPeriods).toHaveLength(1);
  });

  it("handles zero baselines safely in percentage changes", () => {
    expect(calculatePercentageChange(0, 100)).toBeNull();
    expect(calculatePercentageChange(100, 116.6667)).toBe(16.67);
    expect(calculatePercentageChange(30, 42)).toBe(40);
  });

  it("normalizes daily consumption and daily cost accurately", () => {
    const july: BillRecord = {
      id: "jul",
      billLabel: "July",
      startDate: "2026-07-01",
      endDate: "2026-07-30",
      billingDays: 30,
      totalKwh: 3000,
      totalBillInr: 30000,
      tariffRatePerKwh: 10,
      tariffCategory: "Demo",
      syntheticData: true,
      sourceFile: "test.csv",
    };
    const norm = normalizeConsumption(july);
    expect(norm.dailyKwh).toBe(100);
    expect(norm.dailyCostInr).toBe(1000);
    expect(calculateDailyCost(42000, 36)).toBe(1166.67);
  });

  it("rejects invalid appliance operating durations and duplicate appliance IDs", () => {
    expect(calculateApplianceEnergy(1200, 8, 30)).toBeCloseTo(288, 5);
    expect(() => calculateApplianceEnergy(1200, -1, 1)).toThrow();
    expect(() => calculateApplianceEnergy(1200, 25, 1)).toThrow();
    expect(() => calculateApplianceEnergy(-100, 5, 1)).toThrow();
    expect(() => calculateApplianceEnergy(100, 5, -2)).toThrow();

    const dupList = [
      { id: "dup-1" },
      { id: "unique-2" },
      { id: "dup-1" },
    ] as ApplianceRecord[];
    const res = validateUniqueAppliances(dupList);
    expect(res.valid).toBe(false);
    expect(res.duplicateIds).toEqual(["dup-1"]);
  });

  it("prevents negative projected consumption and labels savings as projections", () => {
    expect(() => calculateSavings(1000, -50, 10)).toThrow();
    const s = calculateSavings(4200, 3500, 10);
    expect(s.estimatedKwhSavings).toBe(700);
    expect(s.estimatedMonthlySavingsInr).toBe(7000);
    expect(s.estimatedAnnualSavingsInr).toBe(84000);
    expect(s.label).toBe("ESTIMATED_PROJECTION");
  });

  it("handles payback recovery edge cases correctly", () => {
    expect(calculatePayback(0, 1200).paybackMonths).toBe(0);
    expect(calculatePayback(5000, 2000).paybackMonths).toBe(2.5);
    const noRecovery = calculatePayback(5000, 0);
    expect(noRecovery.recoversInvestment).toBe(false);
    expect(noRecovery.paybackMonths).toBeNull();
    expect(calculatePayback(5000, -300).recoversInvestment).toBe(false);
  });

  it("calculates both flat demo and configurable itemized tariff breakdowns", () => {
    const flat = calculateBill(4200, 36, DEFAULT_DEMO_TARIFF);
    expect(flat.totalBillInr).toBe(42000);
    expect(flat.fixedChargeInr).toBe(0);

    const itemized = calculateBill(3000, 30, EDITABLE_ITEMIZED_TARIFF_TEMPLATE);
    // energy: 3000*7.45 = 22350, fixed: 1200, FAC: 3000*0.75 = 2250, subtotal = 25800
    // duty 16%: 4128, total = 29928
    expect(itemized.energyChargeInr).toBe(22350);
    expect(itemized.fixedChargeInr).toBe(1200);
    expect(itemized.fuelAdjustmentChargeInr).toBe(2250);
    expect(itemized.electricityDutyInr).toBe(4128);
    expect(itemized.totalBillInr).toBe(29928);
    expect(itemized.totalBillInr).toBeCloseTo(
      itemized.energyChargeInr +
        itemized.fixedChargeInr +
        itemized.fuelAdjustmentChargeInr +
        itemized.electricityDutyInr,
      2
    );
  });

  it("reconciles attribution even when effective tariff changes between months", () => {
    const prev = normalizeConsumption({
      id: "p",
      billLabel: "Prev",
      startDate: "2026-07-01",
      endDate: "2026-07-30",
      billingDays: 30,
      totalKwh: 1000,
      totalBillInr: 10000, // ₹10/kWh
      tariffRatePerKwh: 10,
      tariffCategory: "Demo",
      syntheticData: true,
      sourceFile: "t.csv",
    });
    const curr = normalizeConsumption(
      {
        id: "c",
        billLabel: "Curr",
        startDate: "2026-07-31",
        endDate: "2026-09-04",
        billingDays: 36,
        totalKwh: 1500,
        totalBillInr: 16500, // ₹11/kWh
        tariffRatePerKwh: 11,
        tariffCategory: "Demo",
        syntheticData: true,
        sourceFile: "t.csv",
      },
      prev
    );

    const attr = calculateAttribution(prev, curr);
    expect(attr.isReconciled).toBe(true);
    expect(attr.billingPeriodImpactInr).toBe(2000);
    expect(attr.usageIncreaseImpactInr).toBe(3000);
    expect(attr.tariffVarianceImpactInr).toBe(1500);
    expect(attr.reconciledSumInr).toBe(6500);
    expect(attr.totalBillDifferenceInr).toBe(6500);
  });

  it("computes appliance alternative comparisons and BEE setpoint estimates", () => {
    const daikin5Star: ReplacementOption = {
      id: "opt-ac-5star-daikin",
      applianceType: "ac",
      brand: "Daikin",
      modelLabel: "5★ 1.5 Ton",
      energyRating: "5★",
      capacity: "1.5 Ton",
      avgOperatingPowerWatts: 900,
      estimatedInvestmentInr: 44000,
      powerAssumptionNote: "Synthetic",
      syntheticData: true,
    };
    const cmp = compareApplianceAlternative(
      { brand: "Voltas", energyRating: "3★", avgOperatingPowerWatts: 1200 },
      8,
      daikin5Star,
      10,
      30
    );
    expect(cmp.existing.monthlyKwh).toBe(288);
    expect(cmp.alternative.monthlyKwh).toBe(216);
    expect(cmp.projectedMonthlyCostSavingsInr).toBe(720);
    expect(cmp.projectedAnnualCostSavingsInr).toBe(8640);
    expect(cmp.label).toBe("ESTIMATED_PROJECTION");

    const setpoint = calculateAcSetpointSavings(1000, 2, 6);
    expect(setpoint.reductionPct).toBe(12);
    expect(setpoint.projectedAcKwh).toBe(880);
  });

  it("uses all prior bills, meter readings, and itemized/weighted meter rates across the dataset", () => {
    const bills: BillRecord[] = [
      {
        id: "m1",
        billLabel: "May 2026",
        startDate: "2026-05-01",
        endDate: "2026-05-30",
        billingDays: 30,
        totalKwh: 900,
        totalBillInr: 9900,
        tariffRatePerKwh: 9,
        tariffCategory: "Commercial LT",
        fixedChargeInr: 900,
        electricityDutyInr: 900,
        previousReadingKwh: 1000,
        currentReadingKwh: 1900,
        syntheticData: false,
        sourceFile: "utility.csv",
      },
      {
        id: "m2",
        billLabel: "Jun 2026",
        startDate: "2026-05-31",
        endDate: "2026-06-29",
        billingDays: 30,
        totalKwh: 1110,
        totalBillInr: 12000,
        tariffRatePerKwh: 9.2,
        tariffCategory: "Commercial LT",
        fixedChargeInr: 900,
        electricityDutyInr: 1000,
        previousReadingKwh: 1900,
        currentReadingKwh: 3010,
        syntheticData: false,
        sourceFile: "utility.csv",
      },
      {
        id: "m3",
        billLabel: "Jul 2026",
        startDate: "2026-06-30",
        endDate: "2026-07-29",
        billingDays: 30,
        totalKwh: 1170,
        totalBillInr: 12900,
        tariffRatePerKwh: 9.5,
        tariffCategory: "Commercial LT",
        fixedChargeInr: 900,
        electricityDutyInr: 1100,
        previousReadingKwh: 3010,
        currentReadingKwh: 4180,
        syntheticData: false,
        sourceFile: "utility.csv",
      },
    ];

    const normalized = normalizeAllBills(bills);
    const weighted = computeWeightedMeterRatePerKwh(normalized);
    expect(weighted).toBeCloseTo(34800 / 3180, 3);

    const derivedConfig = deriveTariffConfigFromBills(normalized);
    expect(derivedConfig.mode).toBe("itemized");
    expect(derivedConfig.fixedChargePerCycleInr).toBe(900);
    expect(derivedConfig.energyChargePerKwh).toBeGreaterThan(8.5);
    expect(derivedConfig.electricityDutyPercent).toBeGreaterThan(8);

    const engine = runClientInvestigationEngine({
      bills,
      tariffConfig: derivedConfig,
    });
    const hist = engine.attribution?.fullHistorySummary;
    expect(hist).toBeDefined();
    expect(hist?.totalMonthsCount).toBe(3);
    expect(hist?.totalKwhAllBills).toBe(3180);
    expect(hist?.totalBillInrAllBills).toBe(34800);
    expect(hist?.previousMonthsCount).toBe(2);
    // Prior 2 months avg = (900 + 1110) / 60 days = 33.5 kWh/day; July = 39 kWh/day (+16.42%)
    expect(hist?.previousMonthsAvgDailyKwh).toBe(33.5);
    expect(hist?.totalMeteredDiffKwh).toBe(3180);
    // Even though Jun -> Jul was < 10% (+5.4%), Jul vs 2-month baseline (+16.4%) triggers chronic spike detection!
    expect(
      engine.anomalies.some((a) => a.type === "elevated_daily_consumption")
    ).toBe(true);
  });
});

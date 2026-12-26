import { describe, expect, it } from "vitest";
import expectedFixture from "./fixtures/expected-hotel-anomalies.json";
import { runHotelInvestigationEngine } from "@/lib/calculations";

describe("GreenStay Hotel dataset reconciliation & anomaly detection", () => {
  const result = runHotelInvestigationEngine();

  it("loads exact hotel building structure and appliance inventory without duplicates", () => {
    const { dataset, reconciliation } = result;
    expect(dataset.building.name).toBe("GreenStay Hotel");
    expect(dataset.building.floors).toBe(5);
    expect(dataset.building.roomsPerFloor).toBe(8);
    expect(dataset.rooms).toHaveLength(40);
    expect(dataset.bills).toHaveLength(6);
    expect(dataset.hourlyConsumption).toHaveLength(188 * 24);
    expect(reconciliation.duplicateApplianceIds).toEqual([]);

    const counts = dataset.appliances.reduce<Record<string, number>>((acc, a) => {
      acc[a.type] = (acc[a.type] ?? 0) + 1;
      return acc;
    }, {});

    expect(counts).toEqual({
      ac: 30,
      fan: 40,
      led: 120,
      tv: 40,
      water_heater: 20,
      refrigerator: 3,
    });
    expect(dataset.appliances).toHaveLength(253);
  });

  it("reconciles all 6 months across bills.csv, hourly-consumption.csv, and operating-schedules.json", () => {
    const { reconciliation } = result;
    expect(reconciliation.invalidDateRanges).toEqual([]);
    expect(reconciliation.overlappingPeriods).toEqual([]);
    expect(reconciliation.monthResults).toHaveLength(6);

    for (const m of reconciliation.monthResults) {
      expect(m.isReconciled, `${m.billLabel} failed reconciliation`).toBe(true);
      expect(Math.abs(m.billVsHourlyDeltaKwh)).toBeLessThanOrEqual(0.001);
      expect(Math.abs(m.billVsScheduleDeltaKwh)).toBeLessThanOrEqual(0.001);
    }

    expect(reconciliation.allMonthsReconciled).toBe(true);
  });

  it("computes exact billing-day normalization for all 6 months", () => {
    const byLabel = new Map(result.normalizedBills.map((b) => [b.billLabel, b]));

    expect(byLabel.get("March 2026")?.dailyKwh).toBe(95);
    expect(byLabel.get("April 2026")?.dailyKwh).toBe(98);
    expect(byLabel.get("May 2026")?.dailyKwh).toBe(100);
    expect(byLabel.get("June 2026")?.dailyKwh).toBe(99);
    expect(byLabel.get("July 2026")?.dailyKwh).toBe(100);
    expect(byLabel.get("August 2026")?.dailyKwh).toBe(116.67);
    expect(byLabel.get("August 2026")?.dailyKwhPctChangeFromPrevious).toBe(16.67);
    expect(byLabel.get("August 2026")?.billPctChangeFromPrevious).toBe(40);
  });

  it("reconciles rupee attribution exactly to the ₹12,000 bill increase", () => {
    const { attribution } = result;
    const exp = expectedFixture.expectedAttribution;

    expect(attribution.previousBillLabel).toBe(expectedFixture.targetPreviousMonth);
    expect(attribution.currentBillLabel).toBe(expectedFixture.targetCurrentMonth);
    expect(attribution.previousBillInr).toBe(exp.previousBillInr);
    expect(attribution.currentBillInr).toBe(exp.currentBillInr);
    expect(attribution.totalBillDifferenceInr).toBe(exp.totalBillDifferenceInr);
    expect(attribution.billingPeriodImpactInr).toBe(exp.billingPeriodImpactInr);
    expect(attribution.usageIncreaseImpactInr).toBe(exp.usageIncreaseImpactInr);
    expect(attribution.tariffVarianceImpactInr).toBe(exp.tariffVarianceImpactInr);
    expect(attribution.reconciledSumInr).toBe(12000);
    expect(attribution.reconciliationDeltaInr).toBe(0);
    expect(attribution.isReconciled).toBe(true);
    expect(attribution.dailyKwhPctChange).toBe(exp.dailyKwhPctChange);
    expect(attribution.totalBillPctChange).toBe(exp.totalBillPctChange);
  });

  it("detects all 3 seeded anomalies from the separate test fixture", () => {
    const { anomalies } = result;

    // 1. Extended billing period (primary attribution driver)
    const ext = anomalies.find((a) => a.type === "extended_billing_period");
    expect(ext).toBeDefined();
    expect(ext?.measuredValue).toBe(36);
    expect(ext?.baselineValue).toBe(30);
    expect(ext?.estimatedImpactInr).toBe(6000);
    expect(ext?.isSubFinding).toBe(false);
    expect(ext?.parentAttribution).toBe("billing_period");

    // 2. Overnight base-load jump (sub-finding explaining the ₹6,000 daily-usage increase)
    const overnight = anomalies.find((a) => a.type === "overnight_baseload_jump");
    expect(overnight).toBeDefined();
    expect(overnight?.billLabel).toBe("August 2026");
    expect(overnight?.pctChange).toBeGreaterThanOrEqual(50);
    expect(overnight?.isSubFinding).toBe(true);
    expect(overnight?.parentAttribution).toBe("usage_increase");

    // 3. ACs operating in unoccupied rooms (sub-finding explaining the ₹6,000 daily-usage increase)
    const unocc = anomalies.find((a) => a.type === "unoccupied_ac_operation");
    expect(unocc).toBeDefined();
    expect(unocc?.affectedRoomNumbers).toEqual(["204", "207", "302", "305"]);
    expect(unocc?.measuredValue).toBe(12.6);
    expect(unocc?.estimatedImpactInr).toBe(4536);
    expect(unocc?.isSubFinding).toBe(true);
    expect(unocc?.parentAttribution).toBe("usage_increase");

    // Bonus confirmation: elevated normalized daily consumption
    const daily = anomalies.find((a) => a.type === "elevated_daily_consumption");
    expect(daily).toBeDefined();
    expect(daily?.pctChange).toBe(16.67);
  });
});

import { describe, expect, it } from "vitest";
import { runHotelInvestigationEngine } from "@/lib/calculations";
import { runClientInvestigationEngine } from "@/lib/calculations/client-engine";
import { parseAndValidateBillsCsv } from "@/lib/csv/bills-csv";

describe("End-to-end anomaly detection simulation (Demo vs Real-World CSV)", () => {
  it("detects billing-day, daily-usage, overnight, and room anomalies on Hotel Demo", () => {
    const demo = runHotelInvestigationEngine();

    expect(demo.reconciliation.allMonthsReconciled).toBe(true);
    expect(demo.attribution.totalBillDifferenceInr).toBe(12000);
    expect(demo.attribution.billingPeriodImpactInr).toBe(6000);
    expect(demo.attribution.usageIncreaseImpactInr).toBe(6000);
    expect(demo.attribution.dailyKwhPctChange).toBeCloseTo(16.67, 1);

    const types = demo.anomalies.map((a) => a.type);
    expect(types).toContain("extended_billing_period");
    expect(types).toContain("elevated_daily_consumption");
    expect(types).toContain("overnight_baseload_jump");
    expect(types).toContain("unoccupied_ac_operation");
  });

  it("detects bill jump, extra days, meter mismatch, and demand exceedance on real-world CSV", () => {
    const realWorldCsv = [
      "bill_label,start_date,end_date,total_kwh,total_bill_inr,consumer_number,meter_id,previous_reading_kwh,current_reading_kwh,sanctioned_load_kw,max_demand_kw",
      "June 2026,2026-06-01,2026-06-30,1200,12000,COM-409,MTR-991,1000,2200,25,19.2",
      "July 2026,2026-07-01,2026-07-30,1260,12600,COM-409,MTR-991,2200,3460,25,20.1",
      "August 2026,2026-07-31,2026-09-03,2100,21000,COM-409,MTR-991,3460,5680,25,28.5",
    ].join("\n");

    const parsed = parseAndValidateBillsCsv(realWorldCsv, "real-world-sim.csv");
    expect(parsed.valid).toBe(true);
    expect(parsed.records).toHaveLength(3);
    expect(parsed.warnings?.some((w) => w.includes("Meter reading difference"))).toBe(true);
    expect(parsed.warnings?.some((w) => w.includes("exceeded sanctioned load"))).toBe(true);

    const engine = runClientInvestigationEngine({
      investigationId: "sim-real-world",
      bills: parsed.records,
    });

    expect(engine.attribution?.totalBillDifferenceInr).toBe(8400);
    expect(engine.attribution?.billingPeriodImpactInr).toBe(2100);
    expect(engine.attribution?.usageIncreaseImpactInr).toBe(6300);

    const anomalyTypes = engine.anomalies.map((a) => a.type);
    expect(anomalyTypes).toContain("extended_billing_period");
    expect(anomalyTypes).toContain("elevated_daily_consumption");
  });
});

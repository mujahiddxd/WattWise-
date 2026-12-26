import { describe, expect, it } from "vitest";
import { SAMPLE_BILLS_CSV_TEMPLATE, parseAndValidateBillsCsv } from "@/lib/csv/bills-csv";

describe("Bill CSV upload parser & validator", () => {
  it("accepts the downloadable sample template cleanly", () => {
    const res = parseAndValidateBillsCsv(SAMPLE_BILLS_CSV_TEMPLATE, "sample.csv");
    expect(res.valid).toBe(true);
    expect(res.records).toHaveLength(6);
    expect(res.issues).toEqual([]);
    expect(res.duplicates).toEqual([]);
    expect(res.overlappingPeriods).toEqual([]);
  });

  it("rejects missing required columns", () => {
    const res = parseAndValidateBillsCsv("bill_label,total_kwh\nJan,100");
    expect(res.valid).toBe(false);
    expect(res.missingColumns).toContain("start_date");
    expect(res.missingColumns).toContain("end_date");
    expect(res.missingColumns).toContain("total_bill_inr");
  });

  it("rejects duplicate labels and overlapping billing dates", () => {
    const csv = [
      "bill_label,start_date,end_date,billing_days,total_kwh,total_bill_inr",
      "July 2026,2026-07-01,2026-07-31,31,1000,10000",
      "July 2026,2026-07-30,2026-08-30,32,1200,12000",
    ].join("\n");
    const res = parseAndValidateBillsCsv(csv);
    expect(res.valid).toBe(false);
    expect(res.duplicates.length).toBeGreaterThan(0);
    expect(res.overlappingPeriods.length).toBeGreaterThan(0);
  });

  it("rejects missing numeric values and mismatched billing_days", () => {
    const csv = [
      "bill_label,start_date,end_date,billing_days,total_kwh,total_bill_inr",
      "June 2026,2026-06-01,2026-06-30,25,,9000",
    ].join("\n");
    const res = parseAndValidateBillsCsv(csv);
    expect(res.valid).toBe(false);
    expect(res.issues.length).toBeGreaterThan(0);
  });

  it("maps common CSV header aliases into the canonical BillingRecord contract", () => {
    const csv = [
      "month,from_date,to_date,bill_days,consumption_kwh,amount,rate",
      "July 2026,2026-07-01,2026-07-30,30,3000,30000,10",
      "August 2026,2026-07-31,2026-09-04,36,4200,42000,10",
    ].join("\n");
    const res = parseAndValidateBillsCsv(csv, "utility-export.csv");
    expect(res.valid).toBe(true);
    expect(res.mappedColumns).toMatchObject({
      bill_label: "month",
      start_date: "from_date",
      end_date: "to_date",
      billing_days: "bill_days",
      total_kwh: "consumption_kwh",
      total_bill_inr: "amount",
      tariff_rate_per_kwh: "rate",
    });
    expect(res.records[1].totalKwh).toBe(4200);
    expect(res.records[1].totalBillInr).toBe(42000);
    expect(res.records[1].billingDays).toBe(36);

    const unitsAliasCsv = [
      "period,start,end,units,bill_amount",
      "May 2026,2026-05-01,2026-05-31,3100,31000",
    ].join("\n");
    const res2 = parseAndValidateBillsCsv(unitsAliasCsv);
    expect(res2.valid).toBe(true);
    expect(res2.mappedColumns.total_kwh).toBe("units");
    expect(res2.records[0].billingDays).toBe(31);
  });
});

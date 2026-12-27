import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseAndValidateBillsCsv } from "@/lib/csv/bills-csv";
import { parseAndValidateRoomCsv } from "@/lib/csv/rooms-csv";
import { CSV_SAMPLE_PRESETS } from "@/lib/csv/sample-presets";

const SAMPLES_DIR = path.join(process.cwd(), "samples");

describe("Sample CSV test files integrity", () => {
  it("validates hotel-bills-standard.csv cleanly", () => {
    const raw = fs.readFileSync(path.join(SAMPLES_DIR, "csv", "hotel-bills-standard.csv"), "utf-8");
    const res = parseAndValidateBillsCsv(raw, "hotel-bills-standard.csv");
    expect(res.valid).toBe(true);
    expect(res.records).toHaveLength(6);
    expect(res.records[5].billingDays).toBe(36);
    expect(res.records[5].totalKwh).toBe(2700);
    expect(res.records[5].totalBillInr).toBe(27000);
  });

  it("validates hostel-bills-aliases.csv via column alias mapper", () => {
    const raw = fs.readFileSync(path.join(SAMPLES_DIR, "csv", "hostel-bills-aliases.csv"), "utf-8");
    const res = parseAndValidateBillsCsv(raw, "hostel-bills-aliases.csv");
    expect(res.valid).toBe(true);
    expect(res.records).toHaveLength(6);
    expect(res.mappedColumns.total_kwh).toBe("consumption_kwh");
    expect(res.mappedColumns.total_bill_inr).toBe("amount");
  });

  it("validates small-cafe-bills.csv cleanly", () => {
    const raw = fs.readFileSync(path.join(SAMPLES_DIR, "csv", "small-cafe-bills.csv"), "utf-8");
    const res = parseAndValidateBillsCsv(raw, "small-cafe-bills.csv");
    expect(res.valid).toBe(true);
    expect(res.records).toHaveLength(4);
  });

  it("validates room-submeters-sample.csv cleanly", () => {
    const raw = fs.readFileSync(path.join(SAMPLES_DIR, "csv", "room-submeters-sample.csv"), "utf-8");
    const res = parseAndValidateRoomCsv(raw);
    expect(res.valid).toBe(true);
    expect(res.records).toHaveLength(8);
  });

  it("keeps 1-click UI sample presets synced with samples/csv files", () => {
    for (const preset of CSV_SAMPLE_PRESETS) {
      const diskRaw = fs
        .readFileSync(path.join(SAMPLES_DIR, "csv", preset.fileName), "utf-8")
        .replace(/\r\n/g, "\n")
        .trim();
      expect(preset.csv.trim()).toBe(diskRaw);
      const parsed = parseAndValidateBillsCsv(preset.csv, preset.fileName);
      expect(parsed.valid).toBe(true);
    }
  });
});

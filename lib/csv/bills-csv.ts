import Papa from "papaparse";
import { z } from "zod";
import type { BillingRecord } from "@/types";
import { calculateInclusiveDays, validateBillingPeriods } from "@/lib/calculations/normalization";

/**
 * Canonical CSV alias mapper: normalizes common column header variants
 * (`units`, `kwh`, `consumption_kwh`, `bill_days`, `amount`, etc.) into
 * the single canonical `BillingRecord` shape used by both demo data and uploads.
 */
export const BILL_CSV_COLUMN_ALIASES: Record<string, string[]> = {
  id: ["id", "bill_id", "record_id"],
  bill_label: ["bill_label", "label", "month", "period", "billing_month", "bill_month"],
  start_date: ["start_date", "from_date", "period_start", "start", "bill_start"],
  end_date: ["end_date", "to_date", "period_end", "end", "bill_end"],
  billing_days: ["billing_days", "bill_days", "days", "num_days", "period_days"],
  total_kwh: [
    "total_kwh",
    "units",
    "kwh",
    "consumption_kwh",
    "units_consumed",
    "energy_kwh",
    "consumption",
  ],
  total_bill_inr: [
    "total_bill_inr",
    "amount",
    "bill_amount",
    "total_amount",
    "bill_inr",
    "total_bill",
    "cost",
  ],
  tariff_rate_per_kwh: ["tariff_rate_per_kwh", "rate", "rate_per_kwh", "tariff_rate", "unit_rate"],
  tariff_category: ["tariff_category", "category", "tariff"],
  consumer_number: ["consumer_number", "consumer_no", "account_number", "account_no", "ca_number"],
  meter_id: ["meter_id", "meter_no", "meter_number", "serial_no"],
  previous_reading_kwh: ["previous_reading_kwh", "prev_reading", "previous_reading", "opening_reading"],
  current_reading_kwh: ["current_reading_kwh", "curr_reading", "current_reading", "closing_reading"],
  sanctioned_load_kw: ["sanctioned_load_kw", "sanctioned_load", "contract_demand", "contract_demand_kw"],
  max_demand_kw: ["max_demand_kw", "max_demand", "recorded_demand", "md_kw"],
  fixed_charge_inr: ["fixed_charge_inr", "fixed_charge", "demand_charge"],
  electricity_duty_inr: ["electricity_duty_inr", "electricity_duty", "duty", "tax"],
  due_date: ["due_date", "payment_due_date"],
};

const UploadRowSchema = z.object({
  id: z.string().trim().min(1).optional(),
  bill_label: z.string().trim().min(1, "Missing bill_label"),
  start_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "start_date must be YYYY-MM-DD"),
  end_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "end_date must be YYYY-MM-DD"),
  billing_days: z.coerce.number().int().positive("billing_days must be > 0").optional(),
  total_kwh: z.coerce.number().nonnegative("total_kwh must be >= 0"),
  total_bill_inr: z.coerce.number().nonnegative("total_bill_inr must be >= 0"),
  tariff_rate_per_kwh: z.coerce.number().nonnegative().optional(),
  tariff_category: z.string().trim().optional(),
  consumer_number: z.string().trim().optional(),
  meter_id: z.string().trim().optional(),
  previous_reading_kwh: z.coerce.number().nonnegative().optional(),
  current_reading_kwh: z.coerce.number().nonnegative().optional(),
  sanctioned_load_kw: z.coerce.number().nonnegative().optional(),
  max_demand_kw: z.coerce.number().nonnegative().optional(),
  fixed_charge_inr: z.coerce.number().nonnegative().optional(),
  electricity_duty_inr: z.coerce.number().nonnegative().optional(),
  due_date: z.string().trim().optional(),
});

export interface CsvValidationIssue {
  row: number;
  field: string;
  message: string;
}

export interface ParsedBillsCsvResult {
  valid: boolean;
  records: BillingRecord[];
  mappedColumns: Record<string, string>;
  issues: CsvValidationIssue[];
  warnings?: string[];
  duplicates: string[];
  overlappingPeriods: string[];
  missingColumns: string[];
}

export const REQUIRED_BILL_CSV_COLUMNS = [
  "bill_label",
  "start_date",
  "end_date",
  "total_kwh",
  "total_bill_inr",
] as const;

export const SAMPLE_BILLS_CSV_TEMPLATE = [
  "id,bill_label,start_date,end_date,billing_days,total_kwh,total_bill_inr,tariff_rate_per_kwh,tariff_category",
  "sample-1,March 2026,2026-03-01,2026-03-31,31,930,9300,10,Commercial LT (Sample)",
  "sample-2,April 2026,2026-04-01,2026-04-30,30,900,9000,10,Commercial LT (Sample)",
  "sample-3,May 2026,2026-05-01,2026-05-31,31,961,9610,10,Commercial LT (Sample)",
  "sample-4,June 2026,2026-06-01,2026-06-30,30,900,9000,10,Commercial LT (Sample)",
  "sample-5,July 2026,2026-07-01,2026-07-30,30,900,9000,10,Commercial LT (Sample)",
  "sample-6,August 2026,2026-07-31,2026-09-04,36,1296,12960,10,Commercial LT (Sample)",
].join("\n");

function resolveCanonicalHeaderMap(headers: string[]): Record<string, string> {
  const cleanHeaders = headers.map((h) => h.trim().toLowerCase());
  const mapped: Record<string, string> = {};

  for (const [canonical, aliases] of Object.entries(BILL_CSV_COLUMN_ALIASES)) {
    const match = cleanHeaders.find((h) => aliases.includes(h));
    if (match) {
      mapped[canonical] = match;
    }
  }
  return mapped;
}

export function parseAndValidateBillsCsv(
  csvText: string,
  fileName = "uploaded.csv"
): ParsedBillsCsvResult {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim().toLowerCase(),
  });

  const headers = parsed.meta.fields ?? [];
  const mappedColumns = resolveCanonicalHeaderMap(headers);
  const missingColumns = REQUIRED_BILL_CSV_COLUMNS.filter((c) => !mappedColumns[c]);

  if (missingColumns.length > 0) {
    return {
      valid: false,
      records: [],
      mappedColumns,
      issues: missingColumns.map((col) => ({
        row: 0,
        field: col,
        message: `Missing required column "${col}" (accepted aliases: ${BILL_CSV_COLUMN_ALIASES[col].join(", ")})`,
      })),
      duplicates: [],
      overlappingPeriods: [],
      missingColumns,
    };
  }

  const pick = (row: Record<string, string>, canonical: string): string => {
    const header = mappedColumns[canonical];
    return header ? row[header] ?? "" : "";
  };

  const issues: CsvValidationIssue[] = [];
  const warnings: string[] = [];
  const records: BillingRecord[] = [];
  const seenLabels = new Set<string>();
  const seenIds = new Set<string>();
  const duplicates: string[] = [];

  if (parsed.errors.length > 0) {
    for (const err of parsed.errors) {
      issues.push({
        row: (err.row ?? 0) + 2,
        field: "csv",
        message: err.message,
      });
    }
  }

  parsed.data.forEach((rawRow, idx) => {
    const rowNumber = idx + 2;
    const rawDays = pick(rawRow, "billing_days").trim();
    const rawKwh = pick(rawRow, "total_kwh").trim();
    const rawBill = pick(rawRow, "total_bill_inr").trim();
    const rawRate = pick(rawRow, "tariff_rate_per_kwh").trim();
    const optNum = (key: string) => {
      const val = pick(rawRow, key).trim();
      return val === "" ? undefined : val;
    };

    const normalizedInput = {
      id: pick(rawRow, "id").trim() || undefined,
      bill_label: pick(rawRow, "bill_label").trim(),
      start_date: pick(rawRow, "start_date").trim(),
      end_date: pick(rawRow, "end_date").trim(),
      billing_days: rawDays ? rawDays : undefined,
      total_kwh: rawKwh === "" ? undefined : rawKwh,
      total_bill_inr: rawBill === "" ? undefined : rawBill,
      tariff_rate_per_kwh: rawRate ? rawRate : undefined,
      tariff_category: pick(rawRow, "tariff_category").trim() || undefined,
      consumer_number: pick(rawRow, "consumer_number").trim() || undefined,
      meter_id: pick(rawRow, "meter_id").trim() || undefined,
      previous_reading_kwh: optNum("previous_reading_kwh"),
      current_reading_kwh: optNum("current_reading_kwh"),
      sanctioned_load_kw: optNum("sanctioned_load_kw"),
      max_demand_kw: optNum("max_demand_kw"),
      fixed_charge_inr: optNum("fixed_charge_inr"),
      electricity_duty_inr: optNum("electricity_duty_inr"),
      due_date: pick(rawRow, "due_date").trim() || undefined,
    };

    const result = UploadRowSchema.safeParse(normalizedInput);
    if (!result.success) {
      for (const issue of result.error.issues) {
        issues.push({
          row: rowNumber,
          field: String(issue.path[0] ?? "row"),
          message: issue.message,
        });
      }
      return;
    }

    const v = result.data;
    let computedDays: number;
    try {
      computedDays = calculateInclusiveDays(v.start_date, v.end_date);
    } catch (err) {
      issues.push({
        row: rowNumber,
        field: "end_date",
        message: err instanceof Error ? err.message : "Invalid date range",
      });
      return;
    }

    if (v.billing_days !== undefined && v.billing_days !== computedDays) {
      issues.push({
        row: rowNumber,
        field: "billing_days",
        message: `billing_days (${v.billing_days}) does not match calendar days (${computedDays})`,
      });
      return;
    }

    const recordId = v.id ?? `upload-${idx + 1}`;
    if (seenLabels.has(v.bill_label.toLowerCase())) {
      duplicates.push(`Duplicate bill_label "${v.bill_label}" (row ${rowNumber})`);
    }
    if (seenIds.has(recordId)) {
      duplicates.push(`Duplicate id "${recordId}" (row ${rowNumber})`);
    }
    seenLabels.add(v.bill_label.toLowerCase());
    seenIds.add(recordId);

    const rate =
      v.tariff_rate_per_kwh ??
      (v.total_kwh > 0 ? Number((v.total_bill_inr / v.total_kwh).toFixed(4)) : 10);

    if (
      v.previous_reading_kwh !== undefined &&
      v.current_reading_kwh !== undefined
    ) {
      const meterDiff = Number((v.current_reading_kwh - v.previous_reading_kwh).toFixed(2));
      if (Math.abs(meterDiff - v.total_kwh) > 1) {
        warnings.push(
          `Row ${rowNumber} (${v.bill_label}): Meter reading difference (${meterDiff} kWh) does not match billed units (${v.total_kwh} kWh).`
        );
      }
    }

    if (
      v.sanctioned_load_kw !== undefined &&
      v.max_demand_kw !== undefined &&
      v.max_demand_kw > v.sanctioned_load_kw
    ) {
      warnings.push(
        `Row ${rowNumber} (${v.bill_label}): Max demand (${v.max_demand_kw} kW) exceeded sanctioned load (${v.sanctioned_load_kw} kW).`
      );
    }

    records.push({
      id: recordId,
      billLabel: v.bill_label,
      startDate: v.start_date,
      endDate: v.end_date,
      billingDays: computedDays,
      totalKwh: v.total_kwh,
      totalBillInr: v.total_bill_inr,
      tariffRatePerKwh: rate,
      tariffCategory: v.tariff_category ?? "Uploaded CSV",
      syntheticData: false,
      sourceFile: fileName,
      sourceRowNumber: rowNumber,
      ingestionSource: "csv_upload",
      ...(v.consumer_number ? { consumerNumber: v.consumer_number } : {}),
      ...(v.meter_id ? { meterId: v.meter_id } : {}),
      ...(v.previous_reading_kwh !== undefined
        ? { previousReadingKwh: v.previous_reading_kwh }
        : {}),
      ...(v.current_reading_kwh !== undefined
        ? { currentReadingKwh: v.current_reading_kwh }
        : {}),
      ...(v.sanctioned_load_kw !== undefined
        ? { sanctionedLoadKw: v.sanctioned_load_kw }
        : {}),
      ...(v.max_demand_kw !== undefined ? { maxDemandKw: v.max_demand_kw } : {}),
      ...(v.fixed_charge_inr !== undefined
        ? { fixedChargeInr: v.fixed_charge_inr }
        : {}),
      ...(v.electricity_duty_inr !== undefined
        ? { electricityDutyInr: v.electricity_duty_inr }
        : {}),
      ...(v.due_date ? { dueDate: v.due_date } : {}),
    });
  });

  if (records.length === 0 && issues.length === 0) {
    issues.push({
      row: 0,
      field: "csv",
      message: "CSV contains no data rows.",
    });
  }

  // Check for unexplained multi-day gaps between consecutive sorted bills
  const sortedByStart = [...records].sort((a, b) => a.startDate.localeCompare(b.startDate));
  for (let i = 1; i < sortedByStart.length; i++) {
    const prevEnd = Date.parse(`${sortedByStart[i - 1].endDate}T00:00:00Z`);
    const nextStart = Date.parse(`${sortedByStart[i].startDate}T00:00:00Z`);
    const gapDays = Math.round((nextStart - prevEnd) / 86_400_000) - 1;
    if (gapDays > 1) {
      warnings.push(
        `Date gap of ${gapDays} days between ${sortedByStart[i - 1].billLabel} and ${sortedByStart[i].billLabel}.`
      );
    }
  }

  const periodCheck = validateBillingPeriods(records);

  return {
    valid:
      issues.length === 0 &&
      duplicates.length === 0 &&
      periodCheck.valid &&
      records.length > 0,
    records,
    mappedColumns,
    issues,
    ...(warnings.length > 0 ? { warnings } : {}),
    duplicates,
    overlappingPeriods: periodCheck.overlappingPeriods,
    missingColumns,
  };
}

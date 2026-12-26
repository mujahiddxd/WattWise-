import { z } from "zod";
import type { BillingRecord } from "@/types";
import { calculateInclusiveDays } from "@/lib/calculations/normalization";

export const OCR_ALLOWED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
] as const;

export type OcrAllowedMimeType = (typeof OCR_ALLOWED_MIME_TYPES)[number];

export const OCR_MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const OCR_LOW_CONFIDENCE_THRESHOLD = 0.75;

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const optionalNonNegativeNumber = z.preprocess((val) => {
  if (val === null || val === undefined || val === "") return undefined;
  return val;
}, z.coerce.number().finite().nonnegative().optional());

const ConfidenceScoreSchema = z.coerce.number().finite().min(0).max(1);

const optionalConfidenceScore = z.preprocess((val) => {
  if (val === null || val === undefined || val === "") return undefined;
  return val;
}, ConfidenceScoreSchema.optional());

const optionalTrimmedString = z.preprocess((val) => {
  if (val === null || val === undefined || val === "") return undefined;
  return val;
}, z.string().trim().min(1).optional());

export const OcrConfidenceMapSchema = z
  .object({
    bill_label: ConfidenceScoreSchema,
    start_date: ConfidenceScoreSchema,
    end_date: ConfidenceScoreSchema,
    billing_days: ConfidenceScoreSchema,
    total_kwh: ConfidenceScoreSchema,
    total_bill_inr: ConfidenceScoreSchema,
    tariff_category: ConfidenceScoreSchema,
    fixed_charge: optionalConfidenceScore,
    electricity_duty: optionalConfidenceScore,
    consumer_number: optionalConfidenceScore,
    meter_id: optionalConfidenceScore,
    previous_reading_kwh: optionalConfidenceScore,
    current_reading_kwh: optionalConfidenceScore,
    sanctioned_load_kw: optionalConfidenceScore,
    max_demand_kw: optionalConfidenceScore,
    due_date: optionalConfidenceScore,
  })
  .strict();

export type OcrConfidenceMap = z.infer<typeof OcrConfidenceMapSchema>;

/**
 * Strict Zod schema for raw OCR JSON extracted by Gemini Vision into the
 * canonical BillingRecord shape (plus optional utility line items and
 * per-field confidence scores).
 */
export const OcrExtractedBillSchema = z
  .object({
    bill_label: z.string().trim().min(1, "bill_label is required"),
    start_date: z
      .string()
      .trim()
      .regex(ISO_DATE_REGEX, "start_date must be YYYY-MM-DD"),
    end_date: z
      .string()
      .trim()
      .regex(ISO_DATE_REGEX, "end_date must be YYYY-MM-DD"),
    billing_days: z.coerce
      .number()
      .int("billing_days must be an integer")
      .positive("billing_days must be > 0"),
    total_kwh: z.coerce.number().finite().nonnegative("total_kwh must be >= 0"),
    total_bill_inr: z.coerce
      .number()
      .finite()
      .nonnegative("total_bill_inr must be >= 0"),
    tariff_category: z.string().trim().min(1, "tariff_category is required"),
    fixed_charge: optionalNonNegativeNumber,
    electricity_duty: optionalNonNegativeNumber,
    consumer_number: optionalTrimmedString,
    meter_id: optionalTrimmedString,
    previous_reading_kwh: optionalNonNegativeNumber,
    current_reading_kwh: optionalNonNegativeNumber,
    sanctioned_load_kw: optionalNonNegativeNumber,
    max_demand_kw: optionalNonNegativeNumber,
    due_date: optionalTrimmedString,
    confidence: OcrConfidenceMapSchema,
  })
  .strict();

export type OcrExtractedBill = z.infer<typeof OcrExtractedBillSchema>;

export const OCR_FIELD_KEYS = [
  "bill_label",
  "start_date",
  "end_date",
  "billing_days",
  "total_kwh",
  "total_bill_inr",
  "tariff_category",
  "fixed_charge",
  "electricity_duty",
] as const;

export type OcrFieldKey = (typeof OCR_FIELD_KEYS)[number];

/**
 * Strict Zod schema for user-reviewed/edited OCR form data before converting
 * to a canonical BillingRecord and appending to investigationStore.
 */
export const OcrBillDraftSchema = z.object({
  bill_label: z.string().trim().min(1, "Bill label is required"),
  start_date: z
    .string()
    .trim()
    .regex(ISO_DATE_REGEX, "Start date must be YYYY-MM-DD"),
  end_date: z
    .string()
    .trim()
    .regex(ISO_DATE_REGEX, "End date must be YYYY-MM-DD"),
  billing_days: z.coerce
    .number()
    .int("Billing days must be a whole number")
    .positive("Billing days must be > 0"),
  total_kwh: z.coerce
    .number()
    .finite("Total kWh must be a valid number")
    .nonnegative("Total kWh must be >= 0"),
  total_bill_inr: z.coerce
    .number()
    .finite("Total bill INR must be a valid number")
    .nonnegative("Total bill INR must be >= 0"),
  tariff_category: z.string().trim().min(1, "Tariff category is required"),
  fixed_charge: optionalNonNegativeNumber,
  electricity_duty: optionalNonNegativeNumber,
  consumer_number: optionalTrimmedString,
  meter_id: optionalTrimmedString,
  previous_reading_kwh: optionalNonNegativeNumber,
  current_reading_kwh: optionalNonNegativeNumber,
  sanctioned_load_kw: optionalNonNegativeNumber,
  max_demand_kw: optionalNonNegativeNumber,
  due_date: optionalTrimmedString,
});

export type OcrBillDraft = z.infer<typeof OcrBillDraftSchema>;

export interface OcrNormalizationSuccess {
  ok: true;
  data: OcrExtractedBill;
  computedCalendarDays: number | null;
  lowConfidenceFields: OcrFieldKey[];
  warnings: string[];
}

export interface OcrNormalizationFailure {
  ok: false;
  error: string;
  issues: string[];
}

export type OcrNormalizationResult =
  | OcrNormalizationSuccess
  | OcrNormalizationFailure;

export function normalizeMimeType(mimeType: string): string {
  const clean = mimeType.trim().toLowerCase();
  if (clean === "image/jpg") return "image/jpeg";
  return clean;
}

export function validateUploadFileMeta(
  mimeType: string,
  sizeBytes: number
): { valid: true; normalizedMimeType: OcrAllowedMimeType } | { valid: false; error: string } {
  const normalized = normalizeMimeType(mimeType);
  if (!(OCR_ALLOWED_MIME_TYPES as readonly string[]).includes(normalized)) {
    return {
      valid: false,
      error: `Unsupported file type "${mimeType || "unknown"}". Upload a PNG, JPG, WEBP image, or PDF.`,
    };
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return { valid: false, error: "Uploaded file is empty." };
  }
  if (sizeBytes > OCR_MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File exceeds the ${Math.round(OCR_MAX_FILE_SIZE_BYTES / (1024 * 1024))} MB limit.`,
    };
  }
  return { valid: true, normalizedMimeType: normalized as OcrAllowedMimeType };
}

/**
 * Strips optional markdown code fences and parses a JSON object from model output.
 */
export function extractJsonFromModelText(text: string): unknown {
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

export function getLowConfidenceFields(
  confidence: OcrConfidenceMap,
  threshold = OCR_LOW_CONFIDENCE_THRESHOLD
): OcrFieldKey[] {
  const low: OcrFieldKey[] = [];
  for (const key of OCR_FIELD_KEYS) {
    const score = confidence[key];
    if (typeof score === "number" && score < threshold) {
      low.push(key);
    }
  }
  return low;
}

/**
 * Validates and normalizes raw OCR JSON from Gemini Vision strictly with Zod.
 * Flags date range mismatches and low-confidence fields without silently faking values.
 */
export function normalizeOcrBillPayload(raw: unknown): OcrNormalizationResult {
  const parsed = OcrExtractedBillSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map(
      (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`
    );
    return {
      ok: false,
      error: "OCR output failed strict schema validation.",
      issues,
    };
  }

  const data = parsed.data;
  const warnings: string[] = [];
  let computedCalendarDays: number | null = null;

  try {
    computedCalendarDays = calculateInclusiveDays(data.start_date, data.end_date);
    if (computedCalendarDays !== data.billing_days) {
      warnings.push(
        `Extracted billing_days (${data.billing_days}) does not match calendar days (${computedCalendarDays}) for ${data.start_date} to ${data.end_date}. Please verify before confirming.`
      );
    }
  } catch (err) {
    warnings.push(
      err instanceof Error
        ? err.message
        : "Billing date range could not be reconciled. Please verify start and end dates."
    );
  }

  const lowConfidenceFields = getLowConfidenceFields(data.confidence);
  if (lowConfidenceFields.length > 0) {
    warnings.push(
      `Low confidence (< ${Math.round(OCR_LOW_CONFIDENCE_THRESHOLD * 100)}%) on: ${lowConfidenceFields.join(", ")}. Review and confirm before adding.`
    );
  }

  if (
    data.previous_reading_kwh !== undefined &&
    data.current_reading_kwh !== undefined
  ) {
    const meterDiff = Number((data.current_reading_kwh - data.previous_reading_kwh).toFixed(2));
    if (Math.abs(meterDiff - data.total_kwh) > 1) {
      warnings.push(
        `Meter reading difference (${meterDiff} kWh) does not match billed units (${data.total_kwh} kWh). Please verify.`
      );
    }
  }

  if (
    data.sanctioned_load_kw !== undefined &&
    data.max_demand_kw !== undefined &&
    data.max_demand_kw > data.sanctioned_load_kw
  ) {
    warnings.push(
      `Max demand (${data.max_demand_kw} kW) exceeded sanctioned load (${data.sanctioned_load_kw} kW) — check for demand penalty.`
    );
  }

  return {
    ok: true,
    data,
    computedCalendarDays,
    lowConfidenceFields,
    warnings,
  };
}

export interface BuildBillingRecordResult {
  ok: true;
  record: BillingRecord;
}

export interface BuildBillingRecordError {
  ok: false;
  error: string;
  fieldErrors: Record<string, string>;
}

/**
 * Validates a user-confirmed OCR draft and converts it into a canonical BillingRecord.
 */
export function ocrDraftToBillingRecord(
  draftInput: unknown,
  sourceFile: string,
  existingIds: string[] = [],
  ingestionSource: "ocr_verified" | "manual_entry" = "ocr_verified"
): BuildBillingRecordResult | BuildBillingRecordError {
  const parsed = OcrBillDraftSchema.safeParse(draftInput);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      ok: false,
      error: "Please fix invalid fields before adding this billing period.",
      fieldErrors,
    };
  }

  const v = parsed.data;
  let actualDays: number;
  try {
    actualDays = calculateInclusiveDays(v.start_date, v.end_date);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid date range.";
    return {
      ok: false,
      error: message,
      fieldErrors: { end_date: message },
    };
  }

  if (v.billing_days !== actualDays) {
    const message = `Billing days (${v.billing_days}) must match inclusive calendar days (${actualDays}).`;
    return {
      ok: false,
      error: message,
      fieldErrors: { billing_days: message },
    };
  }

  const baseSlug = v.bill_label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  let id = `ocr-${baseSlug || "bill"}-${v.start_date}`;
  let suffix = 2;
  const idSet = new Set(existingIds);
  while (idSet.has(id)) {
    id = `ocr-${baseSlug || "bill"}-${v.start_date}-${suffix}`;
    suffix += 1;
  }

  const tariffRatePerKwh =
    v.total_kwh > 0 ? Number((v.total_bill_inr / v.total_kwh).toFixed(4)) : 0;

  return {
    ok: true,
    record: {
      id,
      billLabel: v.bill_label,
      startDate: v.start_date,
      endDate: v.end_date,
      billingDays: actualDays,
      totalKwh: v.total_kwh,
      totalBillInr: v.total_bill_inr,
      tariffRatePerKwh,
      tariffCategory: v.tariff_category,
      syntheticData: false,
      sourceFile: sourceFile || "ocr-upload",
      ingestionSource,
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
      ...(v.fixed_charge !== undefined ? { fixedChargeInr: v.fixed_charge } : {}),
      ...(v.electricity_duty !== undefined
        ? { electricityDutyInr: v.electricity_duty }
        : {}),
      ...(v.due_date ? { dueDate: v.due_date } : {}),
    },
  };
}


import { z } from "zod";
import type { BillingRecord } from "@/types";
import { calculateInclusiveDays } from "@/lib/calculations/normalization";

export const OCR_ALLOWED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/heic",
  "image/heif",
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
    provider_name: optionalConfidenceScore,
    unit_rate_per_kwh: optionalConfidenceScore,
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
export const OcrPreviousMonthSchema = z.object({
  bill_label: z.string().trim().min(1),
  start_date: optionalTrimmedString,
  end_date: optionalTrimmedString,
  billing_days: optionalNonNegativeNumber,
  total_kwh: z.coerce.number().finite().nonnegative(),
  total_bill_inr: optionalNonNegativeNumber,
});

export type OcrPreviousMonth = z.infer<typeof OcrPreviousMonthSchema>;

export const OcrExtractedBillSchema = z
  .object({
    provider_name: optionalTrimmedString,
    unit_rate_per_kwh: optionalNonNegativeNumber,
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
    previous_months: z.array(OcrPreviousMonthSchema).max(12).optional(),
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
  unit_rate_per_kwh: optionalNonNegativeNumber,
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

export function normalizeMimeType(mimeType: string, fileName?: string): string {
  const clean = mimeType.trim().toLowerCase();
  if (clean === "image/jpg") return "image/jpeg";
  if (clean === "image/x-png") return "image/png";
  if ((!clean || clean === "application/octet-stream") && fileName) {
    const ext = fileName.trim().toLowerCase().split(".").pop();
    if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
    if (ext === "png") return "image/png";
    if (ext === "webp") return "image/webp";
    if (ext === "heic") return "image/heic";
    if (ext === "heif") return "image/heif";
    if (ext === "pdf") return "application/pdf";
  }
  return clean;
}

export function validateUploadFileMeta(
  mimeType: string,
  sizeBytes: number,
  fileName?: string
): { valid: true; normalizedMimeType: OcrAllowedMimeType } | { valid: false; error: string } {
  const normalized = normalizeMimeType(mimeType, fileName);
  if (!(OCR_ALLOWED_MIME_TYPES as readonly string[]).includes(normalized)) {
    return {
      valid: false,
      error: `Unsupported file type "${mimeType || "unknown"}". Upload a PNG, JPG, WEBP, HEIC/HEIF camera image, or PDF.`,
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

const MONTH_INDEX_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const MONTH_NAMES_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function buildIsoDate(year: number, month: number, day: number): string | undefined {
  if (year < 1990 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return undefined;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() + 1 !== month ||
    dt.getUTCDate() !== day
  ) {
    return undefined;
  }
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Coerces common utility bill date formats (YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY,
 * DD-MMM-YYYY, DD MMM YYYY) into canonical YYYY-MM-DD.
 */
export function coerceIsoDate(val: unknown): unknown {
  if (typeof val !== "string") return val;
  const trimmed = val.trim();
  if (!trimmed) return undefined;

  const isoPrefix = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoPrefix) {
    return (
      buildIsoDate(Number(isoPrefix[1]), Number(isoPrefix[2]), Number(isoPrefix[3])) ??
      trimmed
    );
  }

  const dmyNumeric = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (dmyNumeric) {
    const first = Number(dmyNumeric[1]);
    const second = Number(dmyNumeric[2]);
    let year = Number(dmyNumeric[3]);
    if (year < 100) year += 2000;
    // Default DD/MM/YYYY (India/Global); swap to MM/DD/YYYY if second field is day (> 12).
    const [day, month] = second > 12 && first <= 12 ? [second, first] : [first, second];
    return buildIsoDate(year, month, day) ?? trimmed;
  }

  const dmyAlpha = trimmed.match(/^(\d{1,2})[\s,/-]+([A-Za-z]+)[\s,/-]+(\d{2,4})$/);
  if (dmyAlpha) {
    const month = MONTH_INDEX_MAP[dmyAlpha[2].toLowerCase()];
    if (month) {
      const day = Number(dmyAlpha[1]);
      let year = Number(dmyAlpha[3]);
      if (year < 100) year += 2000;
      return buildIsoDate(year, month, day) ?? trimmed;
    }
  }

  return trimmed;
}

/**
 * Strips currency symbols (₹, Rs., INR), commas, and trailing units from positive numeric strings
 * extracted from messy bills while keeping explicit invalid/negative numbers untouched.
 */
export function coerceUtilityNumber(val: unknown): unknown {
  if (typeof val === "number") return val;
  if (typeof val !== "string") return val;
  const cleaned = val
    .replace(/(?:₹|rs\.?|inr|kwh|kw|kva|kvah|days?)/gi, "")
    .replace(/,/g, "")
    .trim();
  if (!cleaned) return undefined;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : val;
}

const KNOWN_EXTRACTED_KEYS = new Set([
  "provider_name",
  "unit_rate_per_kwh",
  "bill_label",
  "start_date",
  "end_date",
  "billing_days",
  "total_kwh",
  "total_bill_inr",
  "tariff_category",
  "fixed_charge",
  "electricity_duty",
  "consumer_number",
  "meter_id",
  "previous_reading_kwh",
  "current_reading_kwh",
  "sanctioned_load_kw",
  "max_demand_kw",
  "due_date",
  "previous_months",
  "confidence",
]);

const KNOWN_CONFIDENCE_KEYS = new Set([
  "provider_name",
  "unit_rate_per_kwh",
  ...OCR_FIELD_KEYS,
  "consumer_number",
  "meter_id",
  "previous_reading_kwh",
  "current_reading_kwh",
  "sanctioned_load_kw",
  "max_demand_kw",
  "due_date",
]);

/**
 * Pre-normalizes diverse utility bill / camera OCR responses before strict Zod validation:
 * - Strips unknown extra keys returned by vision models
 * - Cleans formatted currency/unit strings and DD/MM/YYYY dates
 * - Fills omitted billing_days / start_date / bill_label / tariff_category safely with low confidence
 *   so reviewers are visibly prompted rather than failing with HTTP 422
 */
export function preprocessProviderOcrPayload(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const src = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const key of Object.keys(src)) {
    if (KNOWN_EXTRACTED_KEYS.has(key)) {
      out[key] = src[key];
    }
  }

  for (const dateKey of ["start_date", "end_date", "due_date"]) {
    if (out[dateKey] !== undefined && out[dateKey] !== null) {
      out[dateKey] = coerceIsoDate(out[dateKey]);
    }
  }

  for (const numKey of [
    "billing_days",
    "total_kwh",
    "total_bill_inr",
    "unit_rate_per_kwh",
    "fixed_charge",
    "electricity_duty",
    "previous_reading_kwh",
    "current_reading_kwh",
    "sanctioned_load_kw",
    "max_demand_kw",
  ]) {
    if (out[numKey] !== undefined && out[numKey] !== null) {
      out[numKey] = coerceUtilityNumber(out[numKey]);
    }
  }

  if (Array.isArray(out.previous_months)) {
    const cleanedMonths = out.previous_months
      .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === "object" && !Array.isArray(m)))
      .map((m) => ({
        bill_label: typeof m.bill_label === "string" ? m.bill_label.trim() : "",
        ...(m.start_date ? { start_date: coerceIsoDate(m.start_date) } : {}),
        ...(m.end_date ? { end_date: coerceIsoDate(m.end_date) } : {}),
        ...(m.billing_days !== undefined && m.billing_days !== null
          ? { billing_days: coerceUtilityNumber(m.billing_days) }
          : {}),
        total_kwh: coerceUtilityNumber(m.total_kwh),
        ...(m.total_bill_inr !== undefined && m.total_bill_inr !== null
          ? { total_bill_inr: coerceUtilityNumber(m.total_bill_inr) }
          : {}),
      }))
      .filter((m) => m.bill_label.length > 0 && typeof m.total_kwh === "number" && Number.isFinite(m.total_kwh) && m.total_kwh >= 0);
    if (cleanedMonths.length > 0) {
      out.previous_months = cleanedMonths.slice(0, 12);
    } else {
      delete out.previous_months;
    }
  }

  const rawConf =
    src.confidence && typeof src.confidence === "object" && !Array.isArray(src.confidence)
      ? (src.confidence as Record<string, unknown>)
      : {};
  const conf: Record<string, unknown> = {};
  for (const key of Object.keys(rawConf)) {
    if (KNOWN_CONFIDENCE_KEYS.has(key)) {
      conf[key] = rawConf[key];
    }
  }

  // Derive missing end_date or start_date when only one anchor date + billing_days are printed
  const validStart =
    typeof out.start_date === "string" && ISO_DATE_REGEX.test(out.start_date);
  const validEnd =
    typeof out.end_date === "string" && ISO_DATE_REGEX.test(out.end_date);

  if (validEnd && !validStart) {
    const daysHint =
      typeof out.billing_days === "number" && out.billing_days > 0
        ? Math.min(90, Math.round(out.billing_days))
        : 30;
    const endDt = new Date(`${out.end_date}T00:00:00Z`);
    if (!Number.isNaN(endDt.getTime())) {
      const startDt = new Date(endDt.getTime() - (daysHint - 1) * 86_400_000);
      out.start_date = startDt.toISOString().slice(0, 10);
      if (conf.start_date === undefined || conf.start_date === null) {
        conf.start_date = 0.25;
      }
    }
  }

  if (
    (out.billing_days === undefined || out.billing_days === null) &&
    typeof out.start_date === "string" &&
    typeof out.end_date === "string" &&
    ISO_DATE_REGEX.test(out.start_date) &&
    ISO_DATE_REGEX.test(out.end_date)
  ) {
    try {
      out.billing_days = calculateInclusiveDays(out.start_date, out.end_date);
      if (conf.billing_days === undefined || conf.billing_days === null) {
        conf.billing_days = 0.65;
      }
    } catch {
      // Leave for strict validator to report.
    }
  }

  if (
    (typeof out.bill_label !== "string" || !out.bill_label.trim()) &&
    typeof out.end_date === "string" &&
    ISO_DATE_REGEX.test(out.end_date)
  ) {
    const monthNum = Number(out.end_date.slice(5, 7));
    const yearStr = out.end_date.slice(0, 4);
    const monthName = MONTH_NAMES_FULL[monthNum - 1];
    if (monthName) {
      out.bill_label = `${monthName} ${yearStr}`;
      if (conf.bill_label === undefined || conf.bill_label === null) {
        conf.bill_label = 0.55;
      }
    }
  }

  if (typeof out.tariff_category !== "string" || !out.tariff_category.trim()) {
    out.tariff_category = "General / Verify Category";
    conf.tariff_category = 0.25;
  }

  for (const reqConfKey of [
    "bill_label",
    "start_date",
    "end_date",
    "billing_days",
    "total_kwh",
    "total_bill_inr",
    "tariff_category",
  ]) {
    if (conf[reqConfKey] === undefined || conf[reqConfKey] === null) {
      conf[reqConfKey] = 0.5;
    }
  }

  out.confidence = conf;
  return out;
}

/**
 * Matches a detected provider name string from OCR to a configured DISCOM id when possible.
 */
export function matchDiscomIdFromProviderName(providerName?: string): string {
  if (!providerName) return "";
  const lower = providerName.toLowerCase();
  if (lower.includes("adani")) return "adani-mumbai";
  if (lower.includes("tata")) return "tata-mumbai";
  if (
    lower.includes("msedcl") ||
    lower.includes("mahavitaran") ||
    lower.includes("mahadiscom")
  ) {
    return "msedcl";
  }
  if (lower.includes("best")) return "best-mumbai";
  return "other";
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

  const effectiveFromBill =
    v.total_kwh > 0 ? Number((v.total_bill_inr / v.total_kwh).toFixed(4)) : 0;
  const tariffRatePerKwh =
    v.unit_rate_per_kwh !== undefined && v.unit_rate_per_kwh > 0
      ? Number(v.unit_rate_per_kwh.toFixed(4))
      : effectiveFromBill;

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

/**
 * Converts optional previous-month consumption rows printed on an electricity bill
 * (most recent backwards or chronological) into valid non-overlapping BillingRecords
 * so scanning a single multi-month utility bill unlocks full history & rate math.
 */
export function buildHistoryBillsFromOcr(params: {
  previousMonths: ReadonlyArray<OcrPreviousMonth>;
  currentRecord: BillingRecord;
  existingIds?: string[];
}): BillingRecord[] {
  const { previousMonths, currentRecord, existingIds = [] } = params;
  if (previousMonths.length === 0) return [];

  const currLabelNorm = currentRecord.billLabel.trim().toLowerCase();
  const filtered = previousMonths.filter(
    (m) => m.bill_label.trim().toLowerCase() !== currLabelNorm
  );
  if (filtered.length === 0) return [];

  const effectiveCurrRate =
    currentRecord.totalKwh > 0
      ? currentRecord.totalBillInr / currentRecord.totalKwh
      : currentRecord.tariffRatePerKwh;
  const fallbackRate =
    currentRecord.tariffRatePerKwh > 0 ? currentRecord.tariffRatePerKwh : effectiveCurrRate;

  const idSet = new Set([currentRecord.id, ...existingIds]);
  const out: BillingRecord[] = [];
  let cursorEndMs =
    new Date(`${currentRecord.startDate}T00:00:00Z`).getTime() - 86_400_000;

  // Walk newest-to-oldest if dates aren't explicitly provided.
  for (let i = filtered.length - 1; i >= 0; i--) {
    const m = filtered[i];
    const daysHint =
      m.billing_days !== undefined && m.billing_days > 0
        ? Math.min(90, Math.round(m.billing_days))
        : 30;

    let startDate =
      typeof m.start_date === "string" && ISO_DATE_REGEX.test(m.start_date)
        ? m.start_date
        : undefined;
    let endDate =
      typeof m.end_date === "string" && ISO_DATE_REGEX.test(m.end_date)
        ? m.end_date
        : undefined;

    if (!startDate || !endDate) {
      const endDt = new Date(cursorEndMs);
      const startDt = new Date(cursorEndMs - (daysHint - 1) * 86_400_000);
      endDate = endDt.toISOString().slice(0, 10);
      startDate = startDt.toISOString().slice(0, 10);
      cursorEndMs = startDt.getTime() - 86_400_000;
    }

    let billingDays = daysHint;
    try {
      billingDays = calculateInclusiveDays(startDate, endDate);
    } catch {
      continue;
    }
    if (endDate >= currentRecord.startDate) {
      continue;
    }

    const totalKwh = Number(m.total_kwh);
    const totalBillInr =
      m.total_bill_inr !== undefined
        ? Number(m.total_bill_inr)
        : Number((totalKwh * fallbackRate).toFixed(2));
    const rate =
      totalKwh > 0 ? Number((totalBillInr / totalKwh).toFixed(4)) : fallbackRate;

    const baseSlug = m.bill_label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    let id = `ocr-hist-${baseSlug || "bill"}-${startDate}`;
    let suffix = 2;
    while (idSet.has(id)) {
      id = `ocr-hist-${baseSlug || "bill"}-${startDate}-${suffix}`;
      suffix += 1;
    }
    idSet.add(id);

    out.push({
      id,
      billLabel: m.bill_label.trim(),
      startDate,
      endDate,
      billingDays,
      totalKwh,
      totalBillInr,
      tariffRatePerKwh: rate,
      tariffCategory: currentRecord.tariffCategory,
      syntheticData: false,
      sourceFile: currentRecord.sourceFile,
      ingestionSource: currentRecord.ingestionSource ?? "ocr_verified",
      ...(currentRecord.consumerNumber
        ? { consumerNumber: currentRecord.consumerNumber }
        : {}),
      ...(currentRecord.meterId ? { meterId: currentRecord.meterId } : {}),
    });
  }

  return out.sort((a, b) => a.startDate.localeCompare(b.startDate));
}


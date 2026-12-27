import { describe, expect, it } from "vitest";
import {
  OCR_MAX_FILE_SIZE_BYTES,
  buildHistoryBillsFromOcr,
  extractJsonFromModelText,
  matchDiscomIdFromProviderName,
  normalizeOcrBillPayload,
  ocrDraftToBillingRecord,
  preprocessProviderOcrPayload,
  validateUploadFileMeta,
} from "@/lib/ocr/bill-ocr-schema";

const VALID_OCR_PAYLOAD = {
  bill_label: "September 2026",
  start_date: "2026-09-05",
  end_date: "2026-10-04",
  billing_days: 30,
  total_kwh: 1140,
  total_bill_inr: 12540,
  tariff_category: "Commercial LT",
  fixed_charge: 450,
  electricity_duty: 620.5,
  confidence: {
    bill_label: 0.96,
    start_date: 0.92,
    end_date: 0.91,
    billing_days: 0.95,
    total_kwh: 0.98,
    total_bill_inr: 0.99,
    tariff_category: 0.88,
    fixed_charge: 0.82,
    electricity_duty: 0.8,
  },
};

describe("Electricity Bill OCR file validation & JSON extraction", () => {
  it("accepts PNG, JPG (normalized to JPEG), WEBP, and PDF files within size limit", () => {
    expect(validateUploadFileMeta("image/png", 1024)).toEqual({
      valid: true,
      normalizedMimeType: "image/png",
    });
    expect(validateUploadFileMeta("image/jpg", 2048)).toEqual({
      valid: true,
      normalizedMimeType: "image/jpeg",
    });
    expect(validateUploadFileMeta("image/webp", 4096)).toEqual({
      valid: true,
      normalizedMimeType: "image/webp",
    });
    expect(validateUploadFileMeta("application/pdf", 8192)).toEqual({
      valid: true,
      normalizedMimeType: "application/pdf",
    });
  });

  it("accepts HEIC/HEIF camera images and extension fallback when MIME type is blank", () => {
    expect(validateUploadFileMeta("image/heic", 4096)).toEqual({
      valid: true,
      normalizedMimeType: "image/heic",
    });
    expect(validateUploadFileMeta("image/heif", 4096)).toEqual({
      valid: true,
      normalizedMimeType: "image/heif",
    });
    expect(validateUploadFileMeta("", 4096, "IMG_20260910.JPG")).toEqual({
      valid: true,
      normalizedMimeType: "image/jpeg",
    });
    expect(
      validateUploadFileMeta("application/octet-stream", 4096, "bill.heic")
    ).toEqual({
      valid: true,
      normalizedMimeType: "image/heic",
    });
  });

  it("coerces diverse provider OCR payloads (commas, currency, DD/MM/YYYY, missing dates/category) cleanly", () => {
    const rawFromBilledSlip = {
      provider_name: "MSEDCL (Mahavitaran)",
      bill_label: "",
      start_date: null,
      end_date: "04-Sep-2026",
      billing_days: null,
      total_kwh: "1,450 kWh",
      total_bill_inr: "₹ 16,240.50",
      tariff_category: null,
      extra_provider_note: "Zone B",
      confidence: {
        end_date: 0.94,
        total_kwh: 0.91,
        total_bill_inr: 0.95,
      },
    };
    const res = normalizeOcrBillPayload(preprocessProviderOcrPayload(rawFromBilledSlip));
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.provider_name).toBe("MSEDCL (Mahavitaran)");
    expect(res.data.bill_label).toBe("September 2026");
    expect(res.data.end_date).toBe("2026-09-04");
    expect(res.data.start_date).toBe("2026-08-06");
    expect(res.data.billing_days).toBe(30);
    expect(res.data.total_kwh).toBe(1450);
    expect(res.data.total_bill_inr).toBe(16240.5);
    expect(res.data.tariff_category).toBe("General / Verify Category");
    expect(res.lowConfidenceFields).toContain("start_date");
    expect(res.lowConfidenceFields).toContain("tariff_category");
    expect(matchDiscomIdFromProviderName("MSEDCL (Mahavitaran)")).toBe("msedcl");
    expect(matchDiscomIdFromProviderName("BESCOM Bengaluru")).toBe("other");
  });

  it("rejects unsupported MIME types, empty files, and oversized files", () => {
    expect(validateUploadFileMeta("text/csv", 100).valid).toBe(false);
    expect(validateUploadFileMeta("image/png", 0).valid).toBe(false);
    expect(
      validateUploadFileMeta("application/pdf", OCR_MAX_FILE_SIZE_BYTES + 1).valid
    ).toBe(false);
  });

  it("strips markdown code fences before parsing JSON", () => {
    const fenced = "```json\n{\"bill_label\":\"Sep 2026\"}\n```";
    expect(extractJsonFromModelText(fenced)).toEqual({ bill_label: "Sep 2026" });
    expect(() => extractJsonFromModelText("not json at all")).toThrow();
  });
});

describe("Electricity Bill OCR Zod validation & normalization", () => {
  it("validates a complete OCR payload with no warnings or low-confidence flags", () => {
    const res = normalizeOcrBillPayload(VALID_OCR_PAYLOAD);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.bill_label).toBe("September 2026");
    expect(res.data.fixed_charge).toBe(450);
    expect(res.data.electricity_duty).toBe(620.5);
    expect(res.computedCalendarDays).toBe(30);
    expect(res.lowConfidenceFields).toEqual([]);
    expect(res.warnings).toEqual([]);
  });

  it("normalizes null optional fields to undefined", () => {
    const res = normalizeOcrBillPayload({
      ...VALID_OCR_PAYLOAD,
      fixed_charge: null,
      electricity_duty: null,
      confidence: {
        ...VALID_OCR_PAYLOAD.confidence,
        fixed_charge: null,
        electricity_duty: null,
      },
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.fixed_charge).toBeUndefined();
    expect(res.data.electricity_duty).toBeUndefined();
  });

  it("flags low-confidence fields and billing_days mismatches as warnings", () => {
    const res = normalizeOcrBillPayload({
      ...VALID_OCR_PAYLOAD,
      billing_days: 28,
      confidence: {
        ...VALID_OCR_PAYLOAD.confidence,
        total_kwh: 0.61,
        tariff_category: 0.55,
      },
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.computedCalendarDays).toBe(30);
    expect(res.lowConfidenceFields).toEqual(["total_kwh", "tariff_category"]);
    expect(res.warnings).toHaveLength(2);
  });

  it("strictly rejects unknown keys, bad dates, and out-of-range confidence scores", () => {
    const extraKey = normalizeOcrBillPayload({
      ...VALID_OCR_PAYLOAD,
      hallucinated_field: 123,
    });
    expect(extraKey.ok).toBe(false);

    const badDate = normalizeOcrBillPayload({
      ...VALID_OCR_PAYLOAD,
      start_date: "05-09-2026",
    });
    expect(badDate.ok).toBe(false);

    const badConf = normalizeOcrBillPayload({
      ...VALID_OCR_PAYLOAD,
      confidence: { ...VALID_OCR_PAYLOAD.confidence, total_kwh: 1.5 },
    });
    expect(badConf.ok).toBe(false);
  });

  it("warns when end_date precedes start_date", () => {
    const res = normalizeOcrBillPayload({
      ...VALID_OCR_PAYLOAD,
      start_date: "2026-10-05",
      end_date: "2026-09-05",
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.computedCalendarDays).toBeNull();
    expect(res.warnings.length).toBeGreaterThan(0);
  });
});

describe("ocrDraftToBillingRecord", () => {
  it("converts a verified draft into a canonical BillingRecord with unique IDs", () => {
    const res = ocrDraftToBillingRecord(
      {
        bill_label: "September 2026",
        start_date: "2026-09-05",
        end_date: "2026-10-04",
        billing_days: 30,
        total_kwh: 1000,
        total_bill_inr: 11500,
        tariff_category: "Commercial LT",
      },
      "sept-bill.pdf",
      ["ocr-september-2026-2026-09-05"]
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.record).toEqual({
      id: "ocr-september-2026-2026-09-05-2",
      billLabel: "September 2026",
      startDate: "2026-09-05",
      endDate: "2026-10-04",
      billingDays: 30,
      totalKwh: 1000,
      totalBillInr: 11500,
      tariffRatePerKwh: 11.5,
      tariffCategory: "Commercial LT",
      syntheticData: false,
      sourceFile: "sept-bill.pdf",
      ingestionSource: "ocr_verified",
    });
  });

  it("handles zero kWh safely and rejects mismatched billing days", () => {
    const zeroKwh = ocrDraftToBillingRecord(
      {
        bill_label: "October 2026",
        start_date: "2026-10-05",
        end_date: "2026-11-03",
        billing_days: 30,
        total_kwh: 0,
        total_bill_inr: 500,
        tariff_category: "Commercial LT",
      },
      "oct-bill.png"
    );
    expect(zeroKwh.ok).toBe(true);
    if (zeroKwh.ok) {
      expect(zeroKwh.record.tariffRatePerKwh).toBe(0);
    }

    const mismatch = ocrDraftToBillingRecord(
      {
        bill_label: "October 2026",
        start_date: "2026-10-05",
        end_date: "2026-11-03",
        billing_days: 29,
        total_kwh: 100,
        total_bill_inr: 1000,
        tariff_category: "Commercial LT",
      },
      "oct-bill.png"
    );
    expect(mismatch.ok).toBe(false);
    if (!mismatch.ok) {
      expect(mismatch.fieldErrors.billing_days).toBeDefined();
    }
  });

  it("extracts printed unit_rate_per_kwh and previous_months consumption history into sequential BillingRecords", () => {
    const built = ocrDraftToBillingRecord(
      {
        bill_label: "September 2026",
        start_date: "2026-08-05",
        end_date: "2026-09-04",
        billing_days: 31,
        total_kwh: 1200,
        total_bill_inr: 13200,
        tariff_category: "Commercial LT",
        unit_rate_per_kwh: 9.75,
      },
      "msedcl-sep.jpg"
    );
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(built.record.tariffRatePerKwh).toBe(9.75);

    const history = buildHistoryBillsFromOcr({
      currentRecord: built.record,
      previousMonths: [
        { bill_label: "July 2026", total_kwh: 900 },
        { bill_label: "August 2026", total_kwh: 1000, total_bill_inr: 10500 },
      ],
    });
    expect(history).toHaveLength(2);
    expect(history[0].billLabel).toBe("July 2026");
    expect(history[0].endDate < history[1].startDate).toBe(true);
    expect(history[1].endDate < built.record.startDate).toBe(true);
    expect(history[0].totalBillInr).toBe(8775); // 900 * 9.75
    expect(history[1].totalBillInr).toBe(10500);
  });
});


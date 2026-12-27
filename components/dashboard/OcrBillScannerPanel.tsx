"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Loader2,
  PenLine,
  ScanLine,
  Upload,
} from "lucide-react";
import {
  OCR_LOW_CONFIDENCE_THRESHOLD,
  ocrDraftToBillingRecord,
  type OcrConfidenceMap,
  type OcrExtractedBill,
  type OcrFieldKey,
} from "@/lib/ocr/bill-ocr-schema";
import { calculateInclusiveDays } from "@/lib/calculations/normalization";
import { useInvestigationStore } from "@/store/investigationStore";

export interface OcrDraftFormState {
  bill_label: string;
  start_date: string;
  end_date: string;
  billing_days: string;
  total_kwh: string;
  total_bill_inr: string;
  tariff_category: string;
  fixed_charge: string;
  electricity_duty: string;
  consumer_number: string;
  meter_id: string;
  previous_reading_kwh: string;
  current_reading_kwh: string;
  sanctioned_load_kw: string;
  max_demand_kw: string;
  due_date: string;
}

const EMPTY_DRAFT: OcrDraftFormState = {
  bill_label: "",
  start_date: "",
  end_date: "",
  billing_days: "",
  total_kwh: "",
  total_bill_inr: "",
  tariff_category: "",
  fixed_charge: "",
  electricity_duty: "",
  consumer_number: "",
  meter_id: "",
  previous_reading_kwh: "",
  current_reading_kwh: "",
  sanctioned_load_kw: "",
  max_demand_kw: "",
  due_date: "",
};

interface OcrApiSuccessResponse {
  extracted: OcrExtractedBill;
  computedCalendarDays: number | null;
  lowConfidenceFields: OcrFieldKey[];
  warnings: string[];
  provider: string;
  model: string;
  fileName: string;
}

interface OcrApiErrorResponse {
  error: string;
  code?: string;
  issues?: string[];
}

interface OcrBillScannerPanelProps {
  onSwitchToCsv: () => void;
  onAdded: () => void;
  onRegisterConfirmState?: (state: {
    canConfirm: boolean;
    showConfirm: boolean;
    confirmHandler: () => void;
  }) => void;
}

function formatConfidencePct(score: number): string {
  return `${Math.round(score * 100)}%`;
}

function ConfidenceBadge({ score }: { score: number | undefined }) {
  if (typeof score !== "number") return null;
  const pct = formatConfidencePct(score);
  if (score >= 0.85) {
    return (
      <span className="border-2 border-[#0A0A0A] bg-[#22C55E] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0A0A0A]">
        {pct}
      </span>
    );
  }
  if (score >= OCR_LOW_CONFIDENCE_THRESHOLD) {
    return (
      <span className="border-2 border-[#0A0A0A] bg-[#FACC15] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0A0A0A]">
        {pct}
      </span>
    );
  }
  return (
    <span className="border-2 border-[#0A0A0A] bg-[#FB923C] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0A0A0A]">
      LOW {pct}
    </span>
  );
}

export function OcrBillScannerPanel({
  onSwitchToCsv,
  onAdded,
  onRegisterConfirmState,
}: OcrBillScannerPanelProps) {
  const activeBills = useInvestigationStore((s) => s.activeBills);
  const appendBillPeriod = useInvestigationStore((s) => s.appendBillPeriod);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [errorBanner, setErrorBanner] = useState<OcrApiErrorResponse | null>(null);
  const [providerMeta, setProviderMeta] = useState<string | null>(null);

  const [reviewMode, setReviewMode] = useState<"idle" | "ocr" | "manual">("idle");
  const [draft, setDraft] = useState<OcrDraftFormState>(EMPTY_DRAFT);
  const [confidence, setConfidence] = useState<OcrConfidenceMap | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [lowConfidenceFields, setLowConfidenceFields] = useState<OcrFieldKey[]>([]);
  const [verifiedLowConfidence, setVerifiedLowConfidence] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const calendarDays = useMemo(() => {
    if (!draft.start_date || !draft.end_date) return null;
    try {
      return calculateInclusiveDays(draft.start_date, draft.end_date);
    } catch {
      return null;
    }
  }, [draft.start_date, draft.end_date]);

  const isLowConf = (field: OcrFieldKey) =>
    reviewMode === "ocr" && lowConfidenceFields.includes(field);

  const needsLowConfAck =
    reviewMode === "ocr" && lowConfidenceFields.length > 0 && !verifiedLowConfidence;

  const canConfirm = reviewMode !== "idle" && !isScanning && !needsLowConfAck;

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setErrorBanner(null);
    setSubmitError(null);
    setFieldErrors({});
    setReviewMode("idle");
    setConfidence(null);
    setLowConfidenceFields([]);
    setWarnings([]);
    setVerifiedLowConfidence(false);
  };

  const handleScanBill = async () => {
    if (!selectedFile) return;
    setIsScanning(true);
    setErrorBanner(null);
    setSubmitError(null);
    setFieldErrors({});

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch("/api/ocr-bill", {
        method: "POST",
        body: formData,
      });

      const payload = (await res.json()) as OcrApiSuccessResponse | OcrApiErrorResponse;
      if (!res.ok || !("extracted" in payload)) {
        const errPayload = payload as OcrApiErrorResponse;
        setErrorBanner({
          error:
            errPayload.error ||
            "OCR extraction failed. Enter values manually or upload a CSV instead.",
          code: errPayload.code,
          issues: errPayload.issues,
        });
        return;
      }

      const ex = payload.extracted;
      setDraft({
        bill_label: ex.bill_label,
        start_date: ex.start_date,
        end_date: ex.end_date,
        billing_days: String(ex.billing_days),
        total_kwh: String(ex.total_kwh),
        total_bill_inr: String(ex.total_bill_inr),
        tariff_category: ex.tariff_category,
        fixed_charge: ex.fixed_charge !== undefined ? String(ex.fixed_charge) : "",
        electricity_duty:
          ex.electricity_duty !== undefined ? String(ex.electricity_duty) : "",
        consumer_number: ex.consumer_number ?? "",
        meter_id: ex.meter_id ?? "",
        previous_reading_kwh:
          ex.previous_reading_kwh !== undefined
            ? String(ex.previous_reading_kwh)
            : "",
        current_reading_kwh:
          ex.current_reading_kwh !== undefined ? String(ex.current_reading_kwh) : "",
        sanctioned_load_kw:
          ex.sanctioned_load_kw !== undefined ? String(ex.sanctioned_load_kw) : "",
        max_demand_kw: ex.max_demand_kw !== undefined ? String(ex.max_demand_kw) : "",
        due_date: ex.due_date ?? "",
      });
      setConfidence(ex.confidence);
      setLowConfidenceFields(payload.lowConfidenceFields ?? []);
      setWarnings(payload.warnings ?? []);
      setVerifiedLowConfidence(false);
      setProviderMeta(`${payload.provider.toUpperCase()} · ${payload.model}`);
      setReviewMode("ocr");
    } catch {
      setErrorBanner({
        error:
          "Network error calling /api/ocr-bill. Please retry, enter values manually, or upload a CSV.",
        code: "NETWORK_ERROR",
      });
    } finally {
      setIsScanning(false);
    }
  };

  const handleEnterManually = () => {
    setDraft(EMPTY_DRAFT);
    setConfidence(null);
    setLowConfidenceFields([]);
    setWarnings([]);
    setVerifiedLowConfidence(true);
    setProviderMeta(null);
    setFieldErrors({});
    setSubmitError(null);
    setReviewMode("manual");
  };

  const updateField = (key: keyof OcrDraftFormState, value: string) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (submitError) setSubmitError(null);
  };

  const handleConfirmAdd = () => {
    if (needsLowConfAck) {
      setSubmitError(
        "Please check the box confirming you reviewed all low-confidence fields."
      );
      return;
    }

    const optStr = (v: string) => (v.trim() === "" ? undefined : v.trim());
    const built = ocrDraftToBillingRecord(
      {
        bill_label: draft.bill_label,
        start_date: draft.start_date,
        end_date: draft.end_date,
        billing_days: draft.billing_days,
        total_kwh: draft.total_kwh,
        total_bill_inr: draft.total_bill_inr,
        tariff_category: draft.tariff_category,
        fixed_charge: optStr(draft.fixed_charge),
        electricity_duty: optStr(draft.electricity_duty),
        consumer_number: optStr(draft.consumer_number),
        meter_id: optStr(draft.meter_id),
        previous_reading_kwh: optStr(draft.previous_reading_kwh),
        current_reading_kwh: optStr(draft.current_reading_kwh),
        sanctioned_load_kw: optStr(draft.sanctioned_load_kw),
        max_demand_kw: optStr(draft.max_demand_kw),
        due_date: optStr(draft.due_date),
      },
      selectedFile?.name || "manual-bill-entry",
      activeBills.map((b) => b.id),
      reviewMode === "ocr" ? "ocr_verified" : "manual_entry"
    );

    if (!built.ok) {
      setFieldErrors(built.fieldErrors);
      setSubmitError(built.error);
      return;
    }

    const result = appendBillPeriod(
      built.record,
      selectedFile?.name || "manual-bill-entry"
    );
    if (!result.ok) {
      setSubmitError(result.error);
      return;
    }

    onAdded();
  };

  const confirmRef = useRef(handleConfirmAdd);
  confirmRef.current = handleConfirmAdd;

  useEffect(() => {
    onRegisterConfirmState?.({
      canConfirm,
      showConfirm: reviewMode !== "idle",
      confirmHandler: () => confirmRef.current(),
    });
  }, [canConfirm, reviewMode, onRegisterConfirmState]);

  const isPdf = selectedFile?.type === "application/pdf";

  const fieldBorderClass = (key: keyof OcrDraftFormState) => {
    if (fieldErrors[key]) return "border-[#FF4D4D] bg-[#FF4D4D]/5";
    if (
      reviewMode === "ocr" &&
      (lowConfidenceFields as string[]).includes(key)
    ) {
      return "border-[#FB923C] bg-[#FB923C]/10";
    }
    return "border-[#0A0A0A] bg-white";
  };

  return (
    <div className="space-y-4">
      <div className="card-brutal p-4 flex flex-wrap items-center justify-between gap-3 bg-white">
        <div>
          <p className="font-display text-sm font-bold uppercase">
            Direct Electricity Bill OCR (Gemini Vision)
          </p>
          <p className="mt-1 font-mono text-xs text-[#404040]">
            Upload PNG, JPG, WEBP, or PDF (max 10 MB). Extracted values are NEVER auto-imported without your review.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
          >
            <Upload className="h-3.5 w-3.5" />
            {selectedFile ? "Replace File" : "Choose Bill"}
          </button>
          <button
            type="button"
            onClick={handleScanBill}
            disabled={!selectedFile || isScanning}
            className="btn-volt inline-flex items-center gap-1.5 px-4 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isScanning ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Scanning...
              </>
            ) : (
              <>
                <ScanLine className="h-3.5 w-3.5" />
                Extract Bill Fields
              </>
            )}
          </button>
        </div>
      </div>

      {errorBanner && (
        <div
          className="card-brutal border-t-[6px] border-t-[#FF4D4D] bg-white p-4 space-y-3"
          role="alert"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FF4D4D]" />
            <div className="space-y-1">
              <p className="font-display text-sm font-bold uppercase text-[#0A0A0A]">
                OCR Unavailable — No Values Were Faked
              </p>
              <p className="font-mono text-xs text-[#0A0A0A]">{errorBanner.error}</p>
              {errorBanner.issues && errorBanner.issues.length > 0 && (
                <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-[#404040]">
                  {errorBanner.issues.map((iss, idx) => (
                    <li key={idx}>• {iss}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleEnterManually}
              className="btn-volt inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
            >
              <PenLine className="h-3.5 w-3.5" />
              Enter Manually
            </button>
            <button
              type="button"
              onClick={onSwitchToCsv}
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs uppercase"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload CSV Instead
            </button>
          </div>
        </div>
      )}

      {(selectedFile || reviewMode !== "idle") && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Left: Uploaded Bill Preview */}
          <div className="card-brutal flex flex-col bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b-2 border-[#0A0A0A] bg-[#F4F1EA] px-3 py-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase truncate">
                <FileText className="h-3.5 w-3.5 shrink-0" />
                {selectedFile ? selectedFile.name : "No file attached (manual entry)"}
              </span>
              {selectedFile && (
                <span className="shrink-0 font-mono text-[10px] text-[#404040]">
                  {(selectedFile.size / 1024).toFixed(0)} KB
                </span>
              )}
            </div>
            <div className="flex-1 min-h-[260px] max-h-[460px] overflow-auto bg-[#F4F1EA]/60 p-2 flex items-center justify-center">
              {previewUrl && isPdf && (
                <iframe
                  src={previewUrl}
                  title="Uploaded Electricity Bill PDF Preview"
                  className="h-[420px] w-full border-2 border-[#0A0A0A] bg-white"
                />
              )}
              {previewUrl && !isPdf && (
                <img
                  src={previewUrl}
                  alt="Uploaded Electricity Bill Preview"
                  className="max-h-[420px] w-auto border-2 border-[#0A0A0A] object-contain bg-white"
                />
              )}
              {!previewUrl && (
                <div className="p-6 text-center font-mono text-xs text-[#404040]">
                  Attach a bill image or PDF to preview side-by-side while editing.
                </div>
              )}
            </div>
          </div>

          {/* Right: OCR Review & Edit Form */}
          <div className="card-brutal flex flex-col bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0A0A0A] bg-[#F4F1EA] px-3 py-2">
              <span className="font-display text-xs font-bold uppercase">
                {reviewMode === "ocr"
                  ? "OCR Review & Edit"
                  : reviewMode === "manual"
                    ? "Manual Period Entry"
                    : "Extracted Fields"}
              </span>
              {providerMeta && (
                <span className="border border-[#0A0A0A] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold">
                  {providerMeta}
                </span>
              )}
            </div>

            {reviewMode === "idle" ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
                <ScanLine className="h-8 w-8 text-[#0A0A0A]" />
                <p className="font-mono text-xs text-[#404040]">
                  Click <strong>Extract Bill Fields</strong> to scan this bill with Gemini Vision, or enter values manually.
                </p>
                <button
                  type="button"
                  onClick={handleEnterManually}
                  className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs uppercase"
                >
                  <PenLine className="h-3.5 w-3.5" />
                  Enter Manually
                </button>
              </div>
            ) : (
              <div className="p-3 space-y-3 overflow-y-auto max-h-[460px]">
                {warnings.length > 0 && (
                  <div className="border-2 border-[#0A0A0A] bg-[#FACC15]/30 p-2.5 space-y-1">
                    {warnings.map((w, i) => (
                      <p key={i} className="font-mono text-[11px] text-[#0A0A0A]">
                        • {w}
                      </p>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="ocr-bill-label"
                        className="font-mono text-[11px] font-bold uppercase"
                      >
                        Bill Label *
                      </label>
                      <ConfidenceBadge score={confidence?.bill_label} />
                    </div>
                    <input
                      id="ocr-bill-label"
                      type="text"
                      value={draft.bill_label}
                      onChange={(e) => updateField("bill_label", e.target.value)}
                      placeholder="e.g. September 2026"
                      className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("bill_label")}`}
                    />
                    {fieldErrors.bill_label && (
                      <p className="mt-0.5 font-mono text-[10px] text-[#FF4D4D]">
                        {fieldErrors.bill_label}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="ocr-start-date"
                        className="font-mono text-[11px] font-bold uppercase"
                      >
                        Start Date *
                      </label>
                      <ConfidenceBadge score={confidence?.start_date} />
                    </div>
                    <input
                      id="ocr-start-date"
                      type="date"
                      value={draft.start_date}
                      onChange={(e) => updateField("start_date", e.target.value)}
                      className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("start_date")}`}
                    />
                    {fieldErrors.start_date && (
                      <p className="mt-0.5 font-mono text-[10px] text-[#FF4D4D]">
                        {fieldErrors.start_date}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="ocr-end-date"
                        className="font-mono text-[11px] font-bold uppercase"
                      >
                        End Date *
                      </label>
                      <ConfidenceBadge score={confidence?.end_date} />
                    </div>
                    <input
                      id="ocr-end-date"
                      type="date"
                      value={draft.end_date}
                      onChange={(e) => updateField("end_date", e.target.value)}
                      className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("end_date")}`}
                    />
                    {fieldErrors.end_date && (
                      <p className="mt-0.5 font-mono text-[10px] text-[#FF4D4D]">
                        {fieldErrors.end_date}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="ocr-billing-days"
                        className="font-mono text-[11px] font-bold uppercase"
                      >
                        Billing Days *
                      </label>
                      <ConfidenceBadge score={confidence?.billing_days} />
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        id="ocr-billing-days"
                        type="number"
                        min={1}
                        step={1}
                        value={draft.billing_days}
                        onChange={(e) => updateField("billing_days", e.target.value)}
                        className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("billing_days")}`}
                      />
                      {calendarDays !== null &&
                        String(calendarDays) !== draft.billing_days && (
                          <button
                            type="button"
                            onClick={() =>
                              updateField("billing_days", String(calendarDays))
                            }
                            className="shrink-0 border-2 border-[#0A0A0A] bg-[#FACC15] px-2 font-mono text-[10px] font-bold uppercase"
                            title="Use inclusive calendar days"
                          >
                            Use {calendarDays}
                          </button>
                        )}
                    </div>
                    {fieldErrors.billing_days && (
                      <p className="mt-0.5 font-mono text-[10px] text-[#FF4D4D]">
                        {fieldErrors.billing_days}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="ocr-tariff-category"
                        className="font-mono text-[11px] font-bold uppercase"
                      >
                        Tariff Category *
                      </label>
                      <ConfidenceBadge score={confidence?.tariff_category} />
                    </div>
                    <input
                      id="ocr-tariff-category"
                      type="text"
                      value={draft.tariff_category}
                      onChange={(e) =>
                        updateField("tariff_category", e.target.value)
                      }
                      placeholder="e.g. Commercial LT"
                      className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("tariff_category")}`}
                    />
                    {fieldErrors.tariff_category && (
                      <p className="mt-0.5 font-mono text-[10px] text-[#FF4D4D]">
                        {fieldErrors.tariff_category}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="ocr-total-kwh"
                        className="font-mono text-[11px] font-bold uppercase"
                      >
                        Total kWh *
                      </label>
                      <ConfidenceBadge score={confidence?.total_kwh} />
                    </div>
                    <input
                      id="ocr-total-kwh"
                      type="number"
                      min={0}
                      step="any"
                      value={draft.total_kwh}
                      onChange={(e) => updateField("total_kwh", e.target.value)}
                      className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("total_kwh")}`}
                    />
                    {fieldErrors.total_kwh && (
                      <p className="mt-0.5 font-mono text-[10px] text-[#FF4D4D]">
                        {fieldErrors.total_kwh}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="ocr-total-bill"
                        className="font-mono text-[11px] font-bold uppercase"
                      >
                        Total Bill (INR) *
                      </label>
                      <ConfidenceBadge score={confidence?.total_bill_inr} />
                    </div>
                    <input
                      id="ocr-total-bill"
                      type="number"
                      min={0}
                      step="any"
                      value={draft.total_bill_inr}
                      onChange={(e) =>
                        updateField("total_bill_inr", e.target.value)
                      }
                      className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("total_bill_inr")}`}
                    />
                    {fieldErrors.total_bill_inr && (
                      <p className="mt-0.5 font-mono text-[10px] text-[#FF4D4D]">
                        {fieldErrors.total_bill_inr}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="ocr-fixed-charge"
                        className="font-mono text-[11px] font-bold uppercase"
                      >
                        Fixed Charge (Opt)
                      </label>
                      <ConfidenceBadge score={confidence?.fixed_charge} />
                    </div>
                    <input
                      id="ocr-fixed-charge"
                      type="number"
                      min={0}
                      step="any"
                      value={draft.fixed_charge}
                      onChange={(e) =>
                        updateField("fixed_charge", e.target.value)
                      }
                      placeholder="Optional"
                      className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("fixed_charge")}`}
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="ocr-electricity-duty"
                        className="font-mono text-[11px] font-bold uppercase"
                      >
                        Electricity Duty (Opt)
                      </label>
                      <ConfidenceBadge score={confidence?.electricity_duty} />
                    </div>
                    <input
                      id="ocr-electricity-duty"
                      type="number"
                      min={0}
                      step="any"
                      value={draft.electricity_duty}
                      onChange={(e) =>
                        updateField("electricity_duty", e.target.value)
                      }
                      placeholder="Optional"
                      className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("electricity_duty")}`}
                    />
                  </div>
                </div>

                {/* Extended Utility & Meter Fields (Optional) */}
                <details
                  className="border-2 border-[#0A0A0A] bg-[#F4F1EA]"
                  open={Boolean(
                    draft.consumer_number ||
                      draft.meter_id ||
                      draft.previous_reading_kwh ||
                      draft.current_reading_kwh ||
                      draft.sanctioned_load_kw ||
                      draft.max_demand_kw ||
                      draft.due_date
                  )}
                >
                  <summary className="cursor-pointer select-none px-3 py-2 font-mono text-[11px] font-bold uppercase text-[#0A0A0A]">
                    Meter Readings, Demand &amp; Account Details (Optional)
                  </summary>
                  <div className="grid grid-cols-1 gap-3 border-t-2 border-[#0A0A0A] bg-white p-3 sm:grid-cols-2">
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label
                          htmlFor="ocr-consumer-number"
                          className="font-mono text-[11px] font-bold uppercase"
                        >
                          Consumer No
                        </label>
                        <ConfidenceBadge score={confidence?.consumer_number} />
                      </div>
                      <input
                        id="ocr-consumer-number"
                        type="text"
                        value={draft.consumer_number}
                        onChange={(e) =>
                          updateField("consumer_number", e.target.value)
                        }
                        placeholder="e.g. CA-9081234"
                        className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("consumer_number")}`}
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label
                          htmlFor="ocr-meter-id"
                          className="font-mono text-[11px] font-bold uppercase"
                        >
                          Meter ID
                        </label>
                        <ConfidenceBadge score={confidence?.meter_id} />
                      </div>
                      <input
                        id="ocr-meter-id"
                        type="text"
                        value={draft.meter_id}
                        onChange={(e) => updateField("meter_id", e.target.value)}
                        placeholder="e.g. MTR-4410"
                        className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("meter_id")}`}
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label
                          htmlFor="ocr-prev-reading"
                          className="font-mono text-[11px] font-bold uppercase"
                        >
                          Prev Meter Reading (kWh)
                        </label>
                        <ConfidenceBadge score={confidence?.previous_reading_kwh} />
                      </div>
                      <input
                        id="ocr-prev-reading"
                        type="number"
                        min={0}
                        step="any"
                        value={draft.previous_reading_kwh}
                        onChange={(e) =>
                          updateField("previous_reading_kwh", e.target.value)
                        }
                        placeholder="Optional"
                        className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("previous_reading_kwh")}`}
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label
                          htmlFor="ocr-curr-reading"
                          className="font-mono text-[11px] font-bold uppercase"
                        >
                          Curr Meter Reading (kWh)
                        </label>
                        <ConfidenceBadge score={confidence?.current_reading_kwh} />
                      </div>
                      <input
                        id="ocr-curr-reading"
                        type="number"
                        min={0}
                        step="any"
                        value={draft.current_reading_kwh}
                        onChange={(e) =>
                          updateField("current_reading_kwh", e.target.value)
                        }
                        placeholder="Optional"
                        className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("current_reading_kwh")}`}
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label
                          htmlFor="ocr-sanctioned-load"
                          className="font-mono text-[11px] font-bold uppercase"
                        >
                          Sanctioned Load (kW)
                        </label>
                        <ConfidenceBadge score={confidence?.sanctioned_load_kw} />
                      </div>
                      <input
                        id="ocr-sanctioned-load"
                        type="number"
                        min={0}
                        step="any"
                        value={draft.sanctioned_load_kw}
                        onChange={(e) =>
                          updateField("sanctioned_load_kw", e.target.value)
                        }
                        placeholder="Optional"
                        className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("sanctioned_load_kw")}`}
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label
                          htmlFor="ocr-max-demand"
                          className="font-mono text-[11px] font-bold uppercase"
                        >
                          Max Demand (kW)
                        </label>
                        <ConfidenceBadge score={confidence?.max_demand_kw} />
                      </div>
                      <input
                        id="ocr-max-demand"
                        type="number"
                        min={0}
                        step="any"
                        value={draft.max_demand_kw}
                        onChange={(e) =>
                          updateField("max_demand_kw", e.target.value)
                        }
                        placeholder="Optional"
                        className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("max_demand_kw")}`}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label
                          htmlFor="ocr-due-date"
                          className="font-mono text-[11px] font-bold uppercase"
                        >
                          Due Date
                        </label>
                        <ConfidenceBadge score={confidence?.due_date} />
                      </div>
                      <input
                        id="ocr-due-date"
                        type="date"
                        value={draft.due_date}
                        onChange={(e) => updateField("due_date", e.target.value)}
                        className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("due_date")}`}
                      />
                    </div>
                  </div>
                </details>

                {reviewMode === "ocr" && lowConfidenceFields.length > 0 && (
                  <label className="flex cursor-pointer items-start gap-2 border-2 border-[#0A0A0A] bg-[#FB923C]/20 p-2.5 font-mono text-xs">
                    <input
                      type="checkbox"
                      checked={verifiedLowConfidence}
                      onChange={(e) =>
                        setVerifiedLowConfidence(e.target.checked)
                      }
                      className="mt-0.5 h-4 w-4 accent-[#0A0A0A]"
                    />
                    <span>
                      I have reviewed and verified all highlighted low-confidence fields against the bill preview.
                    </span>
                  </label>
                )}

                {submitError && (
                  <div className="flex items-start gap-2 border-2 border-[#0A0A0A] bg-[#FF4D4D]/15 p-2.5 font-mono text-xs text-[#0A0A0A]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D4D]" />
                    <span>{submitError}</span>
                  </div>
                )}

                {reviewMode === "ocr" &&
                  lowConfidenceFields.length === 0 &&
                  !submitError && (
                    <div className="flex items-center gap-2 border-2 border-[#0A0A0A] bg-[#22C55E]/15 p-2 font-mono text-[11px]">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E]" />
                      <span>
                        All fields extracted at high confidence. Review and click <strong>Confirm &amp; Add Period</strong>.
                      </span>
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


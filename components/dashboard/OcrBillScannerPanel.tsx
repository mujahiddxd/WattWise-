"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileText,
  Loader2,
  PenLine,
  ScanLine,
  Upload,
  X,
} from "lucide-react";
import {
  OCR_LOW_CONFIDENCE_THRESHOLD,
  buildHistoryBillsFromOcr,
  matchDiscomIdFromProviderName,
  ocrDraftToBillingRecord,
  type OcrConfidenceMap,
  type OcrExtractedBill,
  type OcrFieldKey,
  type OcrPreviousMonth,
} from "@/lib/ocr/bill-ocr-schema";
import { prepareBillFileForUpload } from "@/lib/ocr/camera-image";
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
  unit_rate_per_kwh: string;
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
  unit_rate_per_kwh: "",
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
  const dataSourceMode = useInvestigationStore((s) => s.dataSourceMode);
  const appendBillPeriod = useInvestigationStore((s) => s.appendBillPeriod);
  const applyUploadedBills = useInvestigationStore((s) => s.applyUploadedBills);
  const selectedDiscomId = useInvestigationStore((s) => s.selectedDiscomId);
  const setProviderProfile = useInvestigationStore((s) => s.setProviderProfile);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [errorBanner, setErrorBanner] = useState<OcrApiErrorResponse | null>(null);
  const [providerMeta, setProviderMeta] = useState<string | null>(null);
  const [detectedProviderName, setDetectedProviderName] = useState<string | null>(null);
  const [extractedHistoryMonths, setExtractedHistoryMonths] = useState<OcrPreviousMonth[]>([]);
  const [importHistoryMonths, setImportHistoryMonths] = useState(true);
  const isCurrentlySampleData = useInvestigationStore(
    (s) =>
      s.dataSourceMode === "hotel_demo" ||
      Boolean(
        s.uploadedFileName &&
          /^(sample-hotel-6m-bills|hostel-bills-aliases|small-cafe-bills)\.csv$/i.test(
            s.uploadedFileName.trim()
          )
      )
  );
  const [startFresh, setStartFresh] = useState<boolean>(isCurrentlySampleData);

  const [reviewMode, setReviewMode] = useState<"idle" | "ocr" | "manual">("idle");
  const [draft, setDraft] = useState<OcrDraftFormState>(EMPTY_DRAFT);
  const [confidence, setConfidence] = useState<OcrConfidenceMap | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [lowConfidenceFields, setLowConfidenceFields] = useState<OcrFieldKey[]>([]);
  const [verifiedLowConfidence, setVerifiedLowConfidence] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  const calendarDays = useMemo(() => {
    if (!draft.start_date || !draft.end_date) return null;
    try {
      return calculateInclusiveDays(draft.start_date, draft.end_date);
    } catch {
      return null;
    }
  }, [draft.start_date, draft.end_date]);

  const needsLowConfAck =
    reviewMode === "ocr" && lowConfidenceFields.length > 0 && !verifiedLowConfidence;

  const canConfirm = reviewMode !== "idle" && !isScanning && !needsLowConfAck;

  const loadPreparedFile = async (rawFile: File) => {
    const file = await prepareBillFileForUpload(rawFile);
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
    setDetectedProviderName(null);
    setExtractedHistoryMonths([]);
    setVerifiedLowConfidence(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void loadPreparedFile(file);
    e.target.value = "";
  };

  const handleOpenCamera = async () => {
    setCameraError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      cameraInputRef.current?.click();
      return;
    }

    setCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch {
      setCameraError(
        "Camera permission blocked or no live webcam found. Use Device Camera / Gallery Upload below."
      );
      stopCameraStream();
    }
  };

  const handleCloseCamera = () => {
    stopCameraStream();
    setCameraOpen(false);
    setCameraError(null);
  };

  const handleCaptureCameraFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const captured = new File([blob], `camera-bill-${Date.now()}.jpg`, {
          type: "image/jpeg",
          lastModified: Date.now(),
        });
        handleCloseCamera();
        void loadPreparedFile(captured);
      },
      "image/jpeg",
      0.92
    );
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
        unit_rate_per_kwh:
          ex.unit_rate_per_kwh !== undefined ? String(ex.unit_rate_per_kwh) : "",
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
      setDetectedProviderName(ex.provider_name ?? null);
      setExtractedHistoryMonths(ex.previous_months ?? []);
      setImportHistoryMonths((ex.previous_months?.length ?? 0) > 0);
      if (ex.provider_name && !selectedDiscomId) {
        const matched = matchDiscomIdFromProviderName(ex.provider_name);
        if (matched) setProviderProfile({ discomId: matched });
      }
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
    setExtractedHistoryMonths([]);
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
        unit_rate_per_kwh: optStr(draft.unit_rate_per_kwh),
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

    const sourceName = selectedFile?.name || "manual-bill-entry";
    const existingConsumer = activeBills.find((b) => b.consumerNumber)?.consumerNumber?.trim();
    const newConsumer = built.record.consumerNumber?.trim();
    const differentConsumer = Boolean(
      existingConsumer &&
        newConsumer &&
        existingConsumer.replace(/\s+/g, "").toLowerCase() !==
          newConsumer.replace(/\s+/g, "").toLowerCase()
    );
    const shouldReplaceExisting =
      startFresh || isCurrentlySampleData || differentConsumer;

    if (importHistoryMonths && extractedHistoryMonths.length > 0) {
      const existingBase = shouldReplaceExisting ? [] : activeBills;
      const historyBills = buildHistoryBillsFromOcr({
        previousMonths: extractedHistoryMonths,
        currentRecord: built.record,
        existingIds: existingBase.map((b) => b.id),
      });
      const existingLabels = new Set(
        existingBase.map((b) => b.billLabel.trim().toLowerCase())
      );
      const uniqueHistory = historyBills.filter(
        (hb) => !existingLabels.has(hb.billLabel.trim().toLowerCase())
      );
      const merged = [...existingBase, ...uniqueHistory, built.record].sort((a, b) =>
        a.startDate.localeCompare(b.startDate)
      );
      applyUploadedBills(merged, sourceName);
      onAdded();
      return;
    }

    if (shouldReplaceExisting) {
      applyUploadedBills([built.record], sourceName);
      onAdded();
      return;
    }

    const result = appendBillPeriod(built.record, sourceName);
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

  const isPdf =
    selectedFile?.type === "application/pdf" ||
    /\.pdf$/i.test(selectedFile?.name ?? "");
  const isHeic =
    selectedFile?.type === "image/heic" ||
    selectedFile?.type === "image/heif" ||
    /\.(heic|heif)$/i.test(selectedFile?.name ?? "");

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
            Universal Electricity Bill OCR (Files &amp; Camera)
          </p>
          <p className="mt-1 font-mono text-xs text-[#404040]">
            Works with all electricity providers (PNG, JPG, WEBP, HEIC/HEIF camera photos, PDF). Extracted values always require your review.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/heic,image/heif,application/pdf,.png,.jpg,.jpeg,.webp,.heic,.heif,.pdf"
            onChange={handleFileSelect}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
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
            onClick={() => void handleOpenCamera()}
            className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
          >
            <Camera className="h-3.5 w-3.5" />
            Use Camera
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

      {cameraOpen && (
        <div className="card-brutal overflow-hidden bg-white">
          <div className="flex items-center justify-between border-b-2 border-[#0A0A0A] bg-[#FACC15] px-4 py-2">
            <span className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase">
              <Camera className="h-4 w-4" />
              Camera Bill Capture
            </span>
            <button
              type="button"
              onClick={handleCloseCamera}
              className="btn-secondary p-1"
              aria-label="Close camera"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-3 p-4">
            {cameraError ? (
              <div className="border-2 border-[#0A0A0A] bg-[#FFF3C4] p-3 font-mono text-xs text-[#0A0A0A]">
                {cameraError}
              </div>
            ) : (
              <div className="overflow-hidden border-2 border-[#0A0A0A] bg-[#0A0A0A]">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="max-h-[340px] w-full object-contain"
                />
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[#404040]">
                Hold steady in even lighting with the full bill &amp; total amount visible.
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleCloseCamera();
                    cameraInputRef.current?.click();
                  }}
                  className="btn-secondary px-3 py-1.5 text-xs uppercase"
                >
                  Device Camera App
                </button>
                {!cameraError && (
                  <button
                    type="button"
                    onClick={handleCaptureCameraFrame}
                    className="btn-volt inline-flex items-center gap-1.5 px-4 py-1.5 text-xs"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Capture Photo
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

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
              {previewUrl && !isPdf && isHeic && (
                <div className="border-2 border-[#0A0A0A] bg-white p-6 text-center font-mono text-xs text-[#0A0A0A]">
                  <p className="font-bold uppercase">HEIC Camera Photo Ready</p>
                  <p className="mt-1 text-[#404040]">
                    Browser preview isn&apos;t shown for HEIC, but Gemini Vision can scan it directly. Click <strong>Extract Bill Fields</strong>.
                  </p>
                </div>
              )}
              {previewUrl && !isPdf && !isHeic && (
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
                <div className="flex flex-wrap items-center gap-1.5">
                  {detectedProviderName && (
                    <span className="border border-[#0A0A0A] bg-[#FACC15] px-1.5 py-0.5 font-mono text-[10px] font-bold">
                      {detectedProviderName}
                    </span>
                  )}
                  <span className="border border-[#0A0A0A] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold">
                    {providerMeta}
                  </span>
                </div>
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

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="ocr-unit-rate"
                        className="font-mono text-[11px] font-bold uppercase"
                      >
                        Meter Rate ₹/kWh (Opt)
                      </label>
                      <ConfidenceBadge score={confidence?.unit_rate_per_kwh} />
                    </div>
                    <input
                      id="ocr-unit-rate"
                      type="number"
                      min={0}
                      step="any"
                      value={draft.unit_rate_per_kwh}
                      onChange={(e) =>
                        updateField("unit_rate_per_kwh", e.target.value)
                      }
                      placeholder="Printed rate/kWh"
                      className={`w-full border-2 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FACC15] ${fieldBorderClass("unit_rate_per_kwh")}`}
                    />
                  </div>
                </div>

                {extractedHistoryMonths.length > 0 && (
                  <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-2.5 space-y-2">
                    <label className="flex cursor-pointer items-center gap-2 font-mono text-xs font-bold text-[#0A0A0A]">
                      <input
                        type="checkbox"
                        checked={importHistoryMonths}
                        onChange={(e) => setImportHistoryMonths(e.target.checked)}
                        className="h-4 w-4 accent-[#0A0A0A]"
                      />
                      <span>
                        Import {extractedHistoryMonths.length} previous month(s) printed on this bill for comparison
                      </span>
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {extractedHistoryMonths.map((pm, idx) => (
                        <span
                          key={`${pm.bill_label}-${idx}`}
                          className="border border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[10px]"
                        >
                          {pm.bill_label}: {pm.total_kwh} kWh
                          {pm.total_bill_inr !== undefined ? ` (₹${pm.total_bill_inr})` : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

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

                {activeBills.length > 0 && (
                  <label className="flex cursor-pointer items-start gap-2 border-2 border-[#0A0A0A] bg-[#EFF6FF] p-2.5 font-mono text-xs">
                    <input
                      type="checkbox"
                      checked={startFresh || isCurrentlySampleData}
                      disabled={isCurrentlySampleData}
                      onChange={(e) => setStartFresh(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#0A0A0A] disabled:opacity-70"
                    />
                    <span>
                      <strong>Start fresh with this bill</strong>{" "}
                      {isCurrentlySampleData
                        ? "(replaces sample demo bills so your bill displays immediately)."
                        : "(uncheck to append this month to your existing bills)."}
                    </span>
                  </label>
                )}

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


"use client";

import { useCallback, useState, useRef } from "react";
import { Upload, Download, AlertTriangle, CheckCircle2, X, RotateCcw, ScanLine, Building2, Coffee } from "lucide-react";
import {
  SAMPLE_BILLS_CSV_TEMPLATE,
  parseAndValidateBillsCsv,
  type ParsedBillsCsvResult,
} from "@/lib/csv/bills-csv";
import { CSV_SAMPLE_PRESETS, type CsvSamplePreset } from "@/lib/csv/sample-presets";
import { formatInr } from "@/lib/calculations/format";
import { useInvestigationStore } from "@/store/investigationStore";
import { useLanguageStore } from "@/store/languageStore";
import { useModalBehavior } from "@/lib/hooks/useModalBehavior";
import { OcrBillScannerPanel } from "@/components/dashboard/OcrBillScannerPanel";

type UploadModalTab = "csv" | "ocr";

interface CsvUploadModalProps {
  open: boolean;
  onClose: () => void;
}

export function CsvUploadModal({ open, onClose }: CsvUploadModalProps) {
  const applyUploadedBills = useInvestigationStore((s) => s.applyUploadedBills);
  const resetToHotelDemo = useInvestigationStore((s) => s.resetToHotelDemo);
  const dataSourceMode = useInvestigationStore((s) => s.dataSourceMode);
  const lang = useLanguageStore((s) => s.lang);
  const hi = lang === "hi";

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<UploadModalTab>("csv");
  const [fileName, setFileName] = useState<string>("");
  const [parsed, setParsed] = useState<ParsedBillsCsvResult | null>(null);
  const [ocrConfirmState, setOcrConfirmState] = useState<{
    canConfirm: boolean;
    showConfirm: boolean;
    confirmHandler: () => void;
  }>({
    canConfirm: false,
    showConfirm: false,
    confirmHandler: () => {},
  });

  const handleRegisterOcrConfirm = useCallback(
    (state: {
      canConfirm: boolean;
      showConfirm: boolean;
      confirmHandler: () => void;
    }) => {
      setOcrConfirmState(state);
    },
    []
  );

  useModalBehavior(open, onClose);

  if (!open) return null;

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_BILLS_CSV_TEMPLATE], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "wattwise-sample-bills-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const text = await file.text();
    setParsed(parseAndValidateBillsCsv(text, file.name));
  };

  const handleLoadPreset = (preset: CsvSamplePreset) => {
    setFileName(preset.fileName);
    setParsed(parseAndValidateBillsCsv(preset.csv, preset.fileName));
  };

  const handleConfirm = () => {
    if (!parsed || !parsed.valid) return;
    applyUploadedBills(parsed.records, fileName || "uploaded.csv");
    setParsed(null);
    setFileName("");
    onClose();
  };

  const handleResetDemo = () => {
    resetToHotelDemo();
    setParsed(null);
    setFileName("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={activeTab === "csv" ? "Upload Electricity Bill CSV" : "Scan Electricity Bill (OCR)"}
    >
      <div
        className="card-brutal-hero w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden bg-[#F4F1EA]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3.5">
          <div className="flex items-center gap-2">
            {activeTab === "csv" ? (
              <Upload className="h-5 w-5 text-[#0A0A0A]" />
            ) : (
              <ScanLine className="h-5 w-5 text-[#0A0A0A]" />
            )}
            <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#0A0A0A]">
              {activeTab === "csv"
                ? hi
                  ? "बिजली बिल CSV अपलोड करें"
                  : "Upload Electricity Bill CSV"
                : hi
                  ? "बिजली बिल स्कैन करें (OCR)"
                  : "Scan Electricity Bill (OCR)"}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="btn-secondary p-1" aria-label="Close modal">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex border-b-[3px] border-[#0A0A0A] bg-white px-5 pt-2.5 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("csv")}
            className={`inline-flex items-center gap-1.5 border-2 border-b-0 border-[#0A0A0A] px-4 py-2 font-display text-xs font-bold uppercase tracking-wide transition-colors ${
              activeTab === "csv"
                ? "bg-[#FACC15] text-[#0A0A0A]"
                : "bg-[#F4F1EA] text-[#404040] hover:bg-white"
            }`}
            aria-pressed={activeTab === "csv"}
          >
            <Upload className="h-3.5 w-3.5" />
            {hi ? "CSV अपलोड" : "Upload CSV"}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ocr")}
            className={`inline-flex items-center gap-1.5 border-2 border-b-0 border-[#0A0A0A] px-4 py-2 font-display text-xs font-bold uppercase tracking-wide transition-colors ${
              activeTab === "ocr"
                ? "bg-[#FACC15] text-[#0A0A0A]"
                : "bg-[#F4F1EA] text-[#404040] hover:bg-white"
            }`}
            aria-pressed={activeTab === "ocr"}
          >
            <ScanLine className="h-3.5 w-3.5" />
            {hi ? "बिल स्कैन (OCR)" : "Scan Bill (OCR)"}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {activeTab === "ocr" ? (
            <OcrBillScannerPanel
              onSwitchToCsv={() => setActiveTab("csv")}
              onAdded={() => onClose()}
              onRegisterConfirmState={handleRegisterOcrConfirm}
            />
          ) : (
            <>
          <div className="card-brutal p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-sm font-bold uppercase">
                {hi ? "ज़रूरी कॉलम (अलग नाम स्वीकार्य)" : "Required Columns (Aliases Supported)"}
              </p>
              <p className="mt-1 font-mono text-xs text-[#404040]">
                bill_label/month, start_date, end_date, total_kwh (units/kwh/consumption_kwh), total_bill_inr (amount/bill_amount), optional billing_days (bill_days/days)
              </p>
            </div>
            <button type="button" onClick={handleDownloadTemplate} className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase">
              <Download className="h-3.5 w-3.5" />
              {hi ? "सैंपल टेम्पलेट" : "Sample Template"}
            </button>
          </div>

          <div className="card-brutal border-dashed border-[3px] p-6 text-center bg-white space-y-4">
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-volt inline-flex items-center gap-2 px-5 py-2.5 text-sm"
                >
                  <Upload className="h-4 w-4" />
                  {fileName
                    ? `${hi ? "बदलें:" : "Replace:"} ${fileName}`
                    : hi
                      ? "CSV फ़ाइल चुनें"
                      : "Select CSV File"}
                </button>
                {CSV_SAMPLE_PRESETS.map((preset) => {
                  const Icon = preset.id === "hostel_aliases" ? Building2 : Coffee;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleLoadPreset(preset)}
                      className="btn-secondary inline-flex flex-col items-start px-3.5 py-1.5 text-left"
                    >
                      <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase">
                        <Icon className="h-3.5 w-3.5" />
                        {hi ? preset.labelHi : preset.labelEn}
                      </span>
                      <span className="font-mono text-[10px] font-normal text-[#404040]">
                        {hi ? preset.tagHi : preset.tagEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="font-mono text-xs text-[#404040]">
              {hi
                ? "ब्राउज़र में तुरंत जांच: कॉलम नाम मिलान (alias), खाली मान, डुप्लीकेट और तारीख ओवरलैप जांच।"
                : "Validated locally in your browser. Checks columns, missing values, duplicates, and overlapping periods."}
            </p>
          </div>

          {parsed && !parsed.valid && (
            <div className="card-brutal border-t-[6px] border-t-[#FF4D4D] bg-white p-4 space-y-2">
              <div className="flex items-center gap-2 font-display text-sm font-bold uppercase text-[#0A0A0A]">
                <AlertTriangle className="h-4 w-4 text-[#FF4D4D]" />
                {hi ? "सत्यापन विफल — अपलोड से पहले ठीक करें" : "Validation Failed — Fix Before Importing"}
              </div>
              <ul className="space-y-1 font-mono text-xs text-[#0A0A0A]">
                {parsed.issues.map((iss, i) => (
                  <li key={i}>
                    • Row {iss.row} [{iss.field}]: {iss.message}
                  </li>
                ))}
                {parsed.duplicates.map((d, i) => (
                  <li key={`dup-${i}`}>• {d}</li>
                ))}
                {parsed.overlappingPeriods.map((o, i) => (
                  <li key={`ov-${i}`}>• Overlap: {o}</li>
                ))}
              </ul>
            </div>
          )}

          {parsed && parsed.valid && (
            <div className="card-brutal border-t-[6px] border-t-[#22C55E] bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-display text-sm font-bold uppercase text-[#0A0A0A]">
                  <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
                  {hi
                    ? `${parsed.records.length} रिकॉर्ड सही हैं — झलक`
                    : `${parsed.records.length} Records Validated — Preview`}
                </div>
                <span className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                  {hi ? "केवल बिल्डिंग स्तर डेटा (कमरा डेटा नहीं)" : "Building-level view only (no room data)"}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                {Object.entries(parsed.mappedColumns).map(([canonical, source]) => (
                  <span
                    key={canonical}
                    className="border border-[#0A0A0A] bg-[#F4F1EA] px-1.5 py-0.5"
                  >
                    {source} → <strong>{canonical}</strong>
                  </span>
                ))}
              </div>
              <div className="overflow-x-auto border-2 border-[#0A0A0A]">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="border-b-2 border-[#0A0A0A] bg-[#F4F1EA] uppercase">
                    <tr>
                      <th className="px-2.5 py-2">{hi ? "अवधि" : "Label"}</th>
                      <th className="px-2.5 py-2">{hi ? "तारीखें" : "Dates"}</th>
                      <th className="px-2.5 py-2 text-right">{hi ? "दिन" : "Days"}</th>
                      <th className="px-2.5 py-2 text-right">kWh</th>
                      <th className="px-2.5 py-2 text-right">{hi ? "रीडिंग" : "Readings"}</th>
                      <th className="px-2.5 py-2 text-right">{hi ? "बिल" : "Bill"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.records.map((r) => (
                      <tr key={r.id} className="border-b border-[#0A0A0A]/20 last:border-b-0">
                        <td className="px-2.5 py-1.5 font-bold">{r.billLabel}</td>
                        <td className="px-2.5 py-1.5">{r.startDate} → {r.endDate}</td>
                        <td className="px-2.5 py-1.5 text-right">{r.billingDays}</td>
                        <td className="px-2.5 py-1.5 text-right">{r.totalKwh.toLocaleString("en-IN")}</td>
                        <td className="px-2.5 py-1.5 text-right text-[#404040]">
                          {r.previousReadingKwh !== undefined && r.currentReadingKwh !== undefined
                            ? `${r.previousReadingKwh.toLocaleString("en-IN")} → ${r.currentReadingKwh.toLocaleString("en-IN")}`
                            : "—"}
                        </td>
                        <td className="px-2.5 py-1.5 text-right">{formatInr(r.totalBillInr)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {parsed.warnings && parsed.warnings.length > 0 && (
                <div className="border-2 border-[#0A0A0A] bg-[#FFF3C4] p-3 space-y-1">
                  <p className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#0A0A0A]">
                    <AlertTriangle className="h-3.5 w-3.5 text-[#FB923C]" />
                    Bill Checker Warnings ({parsed.warnings.length})
                  </p>
                  <ul className="space-y-0.5 font-mono text-[11px] text-[#0A0A0A]">
                    {parsed.warnings.map((w, i) => (
                      <li key={i}>• {w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-[3px] border-[#0A0A0A] bg-white px-5 py-3">
          <div>
            {dataSourceMode === "uploaded_csv" && (
              <button
                type="button"
                onClick={handleResetDemo}
                className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {hi ? "होटल डेमो पर लौटें" : "Reset to Hotel Demo"}
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="btn-secondary px-4 py-2 text-xs uppercase">
              {hi ? "रद्द करें" : "Cancel"}
            </button>
            {activeTab === "csv" ? (
              <button
                type="button"
                onClick={handleConfirm}
                disabled={!parsed || !parsed.valid}
                className="btn-volt px-4 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40"
              >
                {hi ? "इंपोर्ट पक्का करें" : "Confirm Import"}
              </button>
            ) : (
              ocrConfirmState.showConfirm && (
                <button
                  type="button"
                  onClick={() => ocrConfirmState.confirmHandler()}
                  disabled={!ocrConfirmState.canConfirm}
                  className="btn-volt px-4 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {hi ? "पक्का करें और जोड़ें" : "Confirm & Add Period"}
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

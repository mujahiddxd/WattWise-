"use client";

import { useEffect, useMemo, useState } from "react";
import {
  X,
  Copy,
  Check,
  Download,
  ExternalLink,
  Mail,
  Send,
  Wrench,
  ShieldAlert,
  Building2,
} from "lucide-react";
import {
  INDIA_DISCOMS,
  NATIONAL_HELPLINE,
  STATE_REGULATOR,
  buildComplaintDraft,
  type ComplaintRecipient,
} from "@/lib/report/build-complaint-draft";
import type { SummaryLang } from "@/lib/i18n/summary-strings";
import { DISCOM_NAMES_HI } from "@/lib/utilities/provider-profile";
import { useInvestigationStore } from "@/store/investigationStore";
import { useLanguageStore } from "@/store/languageStore";
import { useModalBehavior } from "@/lib/hooks/useModalBehavior";
import type { AttributionResult, DetectedAnomaly, NormalizedBillRecord } from "@/types";

interface ReportFindingModalProps {
  open: boolean;
  onClose: () => void;
  buildingName: string;
  currentBill: NormalizedBillRecord | null;
  previousBill?: NormalizedBillRecord;
  attribution: AttributionResult | null;
  anomalies: DetectedAnomaly[];
  dataSourceMode: "hotel_demo" | "uploaded_csv";
}

export function ReportFindingModal({
  open,
  onClose,
  buildingName,
  currentBill,
  previousBill,
  attribution,
  anomalies,
  dataSourceMode,
}: ReportFindingModalProps) {
  const selectedDiscomId = useInvestigationStore((s) => s.selectedDiscomId);
  const setProviderProfile = useInvestigationStore((s) => s.setProviderProfile);
  const lang = useLanguageStore((s) => s.lang);
  const hi = lang === "hi";
  const [recipient, setRecipient] = useState<ComplaintRecipient>("discom");
  const [checklistLang, setChecklistLang] = useState<SummaryLang>(lang);
  const [discomId, setDiscomId] = useState<string>(selectedDiscomId || "adani-mumbai");
  const [consumerNumber, setConsumerNumber] = useState<string>(
    currentBill?.consumerNumber ?? ""
  );
  const [meterId, setMeterId] = useState<string>(currentBill?.meterId ?? "");
  const [senderName, setSenderName] = useState<string>("");
  const [priorTicketNumber, setPriorTicketNumber] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open && selectedDiscomId) {
      setDiscomId(selectedDiscomId);
    }
    if (open) {
      setChecklistLang(lang);
      if (currentBill?.consumerNumber) setConsumerNumber(currentBill.consumerNumber);
      if (currentBill?.meterId) setMeterId(currentBill.meterId);
    }
  }, [open, selectedDiscomId, lang, currentBill?.consumerNumber, currentBill?.meterId]);

  const draft = useMemo(() => {
    if (!currentBill) return null;
    return buildComplaintDraft({
      recipient,
      discomId,
      buildingName,
      consumerNumber,
      meterId,
      priorTicketNumber,
      senderName,
      currentBill,
      previousBill,
      attribution,
      anomalies,
      dataSourceMode,
      lang: checklistLang,
    });
  }, [
    recipient,
    discomId,
    buildingName,
    consumerNumber,
    meterId,
    priorTicketNumber,
    senderName,
    currentBill,
    previousBill,
    attribution,
    anomalies,
    dataSourceMode,
    checklistLang,
  ]);

  useModalBehavior(open, onClose);

  if (!open || !currentBill || !draft) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(`${draft.subject}\n\n${draft.body}`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([`${draft.subject}\n\n${draft.body}`], {
      type: "text/plain;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wattwise-${recipient}-${currentBill.billLabel.toLowerCase().replace(/\s+/g, "-")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1${
    draft.targetEmail ? `&to=${encodeURIComponent(draft.targetEmail)}` : ""
  }&su=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Report or Send Finding"
    >
      <div
        className="card-brutal-hero flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden bg-[#F4F1EA]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
          <div className="flex items-center gap-2">
            <Send className="h-5 w-5 text-[#0A0A0A]" />
            <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
              {hi ? "शिकायत / जांच भेजें" : "Report / Send Finding"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary p-1"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Recipient Selector */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setRecipient("discom")}
              className={`border-2 border-[#0A0A0A] p-3 text-left transition-all ${
                recipient === "discom"
                  ? "bg-[#3B82F6] text-white shadow-[3px_3px_0px_#0A0A0A]"
                  : "bg-white text-[#0A0A0A] hover:bg-[#FFF3C4]"
              }`}
            >
              <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase">
                <Building2 className="h-4 w-4" />
                {hi ? "बिजली कंपनी / DISCOM" : "Utility / DISCOM"}
              </div>
              <p
                className={`mt-0.5 font-mono text-[10px] ${
                  recipient === "discom" ? "text-white/90" : "text-[#404040]"
                }`}
              >
                {hi ? "बिल स्पष्टीकरण और मीटर जांच" : "Bill clarification & meter check"}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setRecipient("maintenance")}
              className={`border-2 border-[#0A0A0A] p-3 text-left transition-all ${
                recipient === "maintenance"
                  ? "bg-[#22C55E] text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A]"
                  : "bg-white text-[#0A0A0A] hover:bg-[#FFF3C4]"
              }`}
            >
              <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase">
                <Wrench className="h-4 w-4" />
                {hi ? "मेंटेनेंस स्टाफ़" : "Maintenance Staff"}
              </div>
              <p className="mt-0.5 font-mono text-[10px] text-[#0A0A0A]/80">
                {hi ? "आंतरिक कमरा/AC जांच सूची" : "Internal room/AC checklist"}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setRecipient("cgrf_nch")}
              className={`border-2 border-[#0A0A0A] p-3 text-left transition-all ${
                recipient === "cgrf_nch"
                  ? "bg-[#FB923C] text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A]"
                  : "bg-white text-[#0A0A0A] hover:bg-[#FFF3C4]"
              }`}
            >
              <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase">
                <ShieldAlert className="h-4 w-4" />
                {hi ? "उच्च शिकायत (CGRF / 1915)" : "Escalate (CGRF / 1915)"}
              </div>
              <p className="mt-0.5 font-mono text-[10px] text-[#0A0A0A]/80">
                {hi ? "अनसुलझा बिल विवाद" : "Unresolved billing dispute"}
              </p>
            </button>
          </div>

          {/* Fields */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {recipient !== "maintenance" && (
              <div className="card-brutal bg-white p-3 sm:col-span-2">
                <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                  {hi ? "बिजली कंपनी (DISCOM)" : "Electricity Provider (DISCOM)"}
                </label>
                <select
                  value={discomId}
                  onChange={(e) => {
                    setDiscomId(e.target.value);
                    setProviderProfile({ discomId: e.target.value });
                  }}
                  className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
                >
                  {INDIA_DISCOMS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {hi ? DISCOM_NAMES_HI[d.id] ?? d.name : `${d.name} (${d.region})`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {recipient !== "maintenance" && (
              <>
                <div className="card-brutal bg-white p-3">
                  <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                    {hi ? "उपभोक्ता / खाता संख्या" : "Consumer / Account No."}
                  </label>
                  <input
                    type="text"
                    value={consumerNumber}
                    onChange={(e) => setConsumerNumber(e.target.value)}
                    placeholder={hi ? "बिल पर छपा नंबर" : "Printed on bill"}
                    className="mt-1 w-full border-2 border-[#0A0A0A] px-2.5 py-1 font-mono text-xs font-bold"
                  />
                </div>
                <div className="card-brutal bg-white p-3">
                  <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                    {hi ? "मीटर ID" : "Meter ID"}
                  </label>
                  <input
                    type="text"
                    value={meterId}
                    onChange={(e) => setMeterId(e.target.value)}
                    placeholder={hi ? "जैसे: MTR-88412" : "e.g. MTR-88412"}
                    className="mt-1 w-full border-2 border-[#0A0A0A] px-2.5 py-1 font-mono text-xs font-bold"
                  />
                </div>
              </>
            )}

            <div className="card-brutal bg-white p-3">
              <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                {hi ? "आपका नाम / पद" : "Your Name / Role"}
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder={hi ? "जैसे: होटल मैनेजर" : "e.g. Hotel Manager"}
                className="mt-1 w-full border-2 border-[#0A0A0A] px-2.5 py-1 font-mono text-xs font-bold"
              />
            </div>

            {recipient === "cgrf_nch" && (
              <div className="card-brutal bg-white p-3">
                <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                  {hi ? "पिछली शिकायत / SR संख्या" : "Prior DISCOM Ticket / SR No."}
                </label>
                <input
                  type="text"
                  value={priorTicketNumber}
                  onChange={(e) => setPriorTicketNumber(e.target.value)}
                  placeholder={hi ? "आगे बढ़ाने के लिए आवश्यक" : "Required for escalation"}
                  className="mt-1 w-full border-2 border-[#0A0A0A] px-2.5 py-1 font-mono text-xs font-bold"
                />
              </div>
            )}
          </div>

          {/* Generated Draft Preview */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] font-bold uppercase text-[#404040]">
                {recipient === "maintenance"
                  ? hi
                    ? `तैयार ड्राफ्ट · साझा करें: ${draft.helpline}`
                    : `Generated Draft · ${draft.helpline}`
                  : `${hi ? "तैयार ड्राफ्ट · हेल्पलाइन:" : "Generated Draft · Helpline:"} ${draft.helpline}`}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {recipient === "maintenance" && (
                  <div className="flex border-2 border-[#0A0A0A] bg-white font-mono text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setChecklistLang("en")}
                      className={`px-2 py-0.5 ${
                        checklistLang === "en" ? "bg-[#0A0A0A] text-[#FACC15]" : "text-[#0A0A0A]"
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => setChecklistLang("hi")}
                      className={`border-l-2 border-[#0A0A0A] px-2 py-0.5 ${
                        checklistLang === "hi" ? "bg-[#0A0A0A] text-[#FACC15]" : "text-[#0A0A0A]"
                      }`}
                    >
                      हिंदी
                    </button>
                  </div>
                )}
                {draft.portalUrl && (
                  <a
                    href={draft.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 border-2 border-[#0A0A0A] bg-white px-2.5 py-1 font-mono text-[11px] font-bold hover:bg-[#FACC15]"
                  >
                    {draft.portalLabel}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 rounded-lg border-2 border-[#0A0A0A] bg-[#EFF6FF] px-3 py-2 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1 font-bold uppercase text-[#1D4ED8]">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                {hi ? "प्राप्तकर्ता (To):" : "To:"}
              </span>
              {draft.targetEmail ? (
                <span className="font-bold text-[#0A0A0A]">{draft.targetEmail}</span>
              ) : (
                <span className="text-[#404040]">
                  {hi
                    ? "Gmail में प्राप्तकर्ता का पता दर्ज करें"
                    : "Enter recipient email in Gmail (use official portal for Tata/BEST/CGRF)"}
                </span>
              )}
            </div>
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap border-2 border-[#0A0A0A] bg-white p-4 font-mono text-xs leading-relaxed text-[#0A0A0A]">
              {draft.body.includes("Subject:")
                ? draft.body
                : `Subject: ${draft.subject}\n\n${draft.body}`}
            </pre>
          </div>

          <div className="border-2 border-[#0A0A0A] bg-[#FFF3C4] p-3 font-mono text-[11px]">
            {hi ? (
              <>
                <strong>स्पष्ट सूचना:</strong> WattWise केवल प्रमाण-आधारित ड्राफ्ट तैयार करता है; यह
                बिजली कंपनी के पोर्टल पर अपने आप शिकायत जमा <strong>नहीं</strong> करता। अनसुलझे
                विवादों के लिए{" "}
                <a
                  href={STATE_REGULATOR.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-bold"
                >
                  MERC / ओम्बड्समैन
                </a>{" "}
                या{" "}
                <a
                  href={NATIONAL_HELPLINE.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-bold"
                >
                  राष्ट्रीय उपभोक्ता हेल्पलाइन ({NATIONAL_HELPLINE.helpline})
                </a>{" "}
                से संपर्क करें।
              </>
            ) : (
              <>
                <strong>Honest Notice:</strong> WattWise prepares your evidence-backed draft; it does{" "}
                <strong>NOT</strong> submit forms automatically to utility servers. For unresolved
                disputes, escalate via{" "}
                <a
                  href={STATE_REGULATOR.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-bold"
                >
                  MERC / Ombudsman
                </a>{" "}
                or{" "}
                <a
                  href={NATIONAL_HELPLINE.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-bold"
                >
                  National Consumer Helpline ({NATIONAL_HELPLINE.helpline})
                </a>
                .
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-[3px] border-[#0A0A0A] bg-white px-5 py-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="btn-volt inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied
                ? hi
                  ? "कॉपी हो गया!"
                  : "Copied!"
                : hi
                  ? "ड्राफ्ट कॉपी करें"
                  : "Copy Draft"}
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
            >
              <Download className="h-3.5 w-3.5" />
              {hi ? ".TXT डाउनलोड करें" : "Download .TXT"}
            </button>
            <a
              href={gmailHref}
              target="_blank"
              rel="noopener noreferrer"
              title={
                draft.targetEmail
                  ? `Compose in Gmail addressed to ${draft.targetEmail}`
                  : "Compose in Gmail with draft pre-filled"
              }
              className="inline-flex items-center gap-1.5 border-2 border-[#0A0A0A] bg-[#EA4335] px-5 py-2 font-display text-xs font-bold uppercase text-white shadow-[4px_4px_0px_#0A0A0A] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[#DC2626] hover:shadow-[3px_3px_0px_#0A0A0A]"
            >
              <Mail className="h-4 w-4" />
              {hi ? "Gmail में खोलें" : "Open Gmail"}
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary px-4 py-2 text-xs uppercase"
          >
            {hi ? "बंद करें" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}

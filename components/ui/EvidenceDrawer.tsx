"use client";

import { useEffect } from "react";
import { X, FileSpreadsheet, Calculator, Activity, UserCheck, BookOpen } from "lucide-react";
import { useInvestigationStore } from "@/store/investigationStore";
import { useLanguageStore } from "@/store/languageStore";
import { APP_STRINGS } from "@/lib/i18n/strings";
import type { ExhibitSourceType } from "@/types";

const SOURCE_META: Record<
  ExhibitSourceType,
  { label: string; bg: string; icon: typeof FileSpreadsheet }
> = {
  csv_row: { label: "CSV ROW", bg: "bg-[#3B82F6] text-white", icon: FileSpreadsheet },
  calculation: { label: "CALCULATION", bg: "bg-[#22C55E] text-[#0A0A0A]", icon: Calculator },
  hourly_pattern: { label: "HOURLY PATTERN", bg: "bg-[#FB923C] text-[#0A0A0A]", icon: Activity },
  user_input: { label: "USER INPUT", bg: "bg-[#FACC15] text-[#0A0A0A]", icon: UserCheck },
  bee_guideline: { label: "BEE GUIDELINE", bg: "bg-[#A855F7] text-white", icon: BookOpen },
};

export function EvidenceDrawer() {
  const activeExhibitId = useInvestigationStore((s) => s.activeExhibitId);
  const exhibit = useInvestigationStore((s) =>
    s.activeExhibitId ? s.exhibits[s.activeExhibitId] : null
  );
  const closeExhibit = useInvestigationStore((s) => s.closeExhibit);
  const lang = useLanguageStore((s) => s.lang);
  const t = APP_STRINGS[lang].evidence;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeExhibit();
    };
    if (activeExhibitId) {
      window.addEventListener("keydown", onKeyDown);
    }
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeExhibitId, closeExhibit]);

  if (!activeExhibitId || !exhibit) return null;

  const meta = SOURCE_META[exhibit.sourceType];
  const Icon = meta.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0A0A0A]/40"
      onClick={closeExhibit}
      role="dialog"
      aria-modal="true"
      aria-label={`Evidence ${exhibit.id}`}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l-[3px] border-[#0A0A0A] bg-[#F4F1EA] shadow-[-6px_0px_0px_#0A0A0A]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-[3px] border-[#0A0A0A] bg-white px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center border-2 border-[#0A0A0A] bg-[#FACC15] px-2 py-0.5 font-mono text-sm font-bold text-[#0A0A0A]">
              [{exhibit.id}]
            </span>
            <span
              className={`inline-flex items-center gap-1 border-2 border-[#0A0A0A] px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${meta.bg}`}
            >
              <Icon className="h-3.5 w-3.5" />
              {meta.label}
            </span>
          </div>
          <button
            type="button"
            onClick={closeExhibit}
            className="btn-secondary p-1.5"
            aria-label="Close evidence drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#404040]">
              {t.titleLabel}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-[#0A0A0A]">
              {exhibit.title}
            </h2>
            {exhibit.billLabel && (
              <p className="mt-1 font-mono text-xs text-[#404040]">
                {t.periodPrefix}: {exhibit.billLabel}
              </p>
            )}
          </div>

          <div className="card-brutal p-4">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#404040]">
              {t.valueLabel}
            </p>
            <p className="mt-1 tabular-nums-mono text-2xl font-bold text-[#0A0A0A]">
              {typeof exhibit.value === "number"
                ? exhibit.value.toLocaleString("en-IN")
                : String(exhibit.value)}
              {exhibit.unit ? <span className="ml-1.5 text-sm font-medium text-[#404040]">{exhibit.unit}</span> : null}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {exhibit.syntheticData ? (
                <span className="synthetic-stamp">{t.syntheticBadge}</span>
              ) : exhibit.sourceType === "bee_guideline" ? (
                <span className="inline-flex border-2 border-[#0A0A0A] bg-[#A855F7] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                  PUBLIC REFERENCE
                </span>
              ) : exhibit.ingestionSource === "ocr_verified" ||
                exhibit.rawReference?.ingestionSource === "ocr_verified" ? (
                <span className="inline-flex border-2 border-[#0A0A0A] bg-[#FACC15] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0A0A0A]">
                  OCR VERIFIED BY USER
                </span>
              ) : exhibit.sourceType === "user_input" ? (
                <span className="inline-flex border-2 border-[#0A0A0A] bg-[#FACC15] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0A0A0A]">
                  USER REPORTED
                </span>
              ) : (
                <span className="inline-flex border-2 border-[#0A0A0A] bg-[#22C55E] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0A0A0A]">
                  USER UPLOADED
                </span>
              )}
              {typeof exhibit.rawReference?.sourceFile === "string" && (
                <span className="border border-[#0A0A0A] bg-[#F4F1EA] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0A0A0A]">
                  {exhibit.rawReference.sourceFile}
                  {typeof exhibit.rawReference?.sourceRowNumber === "number"
                    ? ` · Row ${exhibit.rawReference.sourceRowNumber}`
                    : ""}
                </span>
              )}
            </div>
          </div>

          {exhibit.formula && (
            <div>
              <p className="mb-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#404040]">
                {t.formulaLabel}
              </p>
              <div className="border-2 border-[#0A0A0A] bg-[#0A0A0A] p-3 font-mono text-xs leading-relaxed text-[#22C55E] shadow-[4px_4px_0px_#FACC15]">
                {exhibit.formula}
              </div>
            </div>
          )}

          <div>
            <p className="mb-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#404040]">
              Underlying Raw Reference
            </p>
            <pre className="overflow-x-auto border-2 border-[#0A0A0A] bg-white p-3 font-mono text-xs leading-relaxed text-[#0A0A0A] shadow-[4px_4px_0px_#0A0A0A]">
              {JSON.stringify(exhibit.rawReference, null, 2)}
            </pre>
          </div>
        </div>

        <div className="border-t-2 border-[#0A0A0A] bg-white px-5 py-3">
          <p className="font-mono text-[11px] text-[#404040]">
            {t.footerNote}
          </p>
        </div>
      </aside>
    </div>
  );
}

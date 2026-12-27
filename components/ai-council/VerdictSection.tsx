"use client";

import { useState } from "react";
import { Check, Undo2, AlertCircle, ShieldAlert, CheckCircle2, Send } from "lucide-react";
import { ExhibitBadge } from "@/components/ui/ExhibitBadge";
import { ReportFindingModal } from "@/components/report/ReportFindingModal";
import { useInvestigationStore } from "@/store/investigationStore";
import { useLanguageStore } from "@/store/languageStore";
import { APP_STRINGS } from "@/lib/i18n/strings";
import {
  translateActionCopy,
  translatePaybackLabel,
} from "@/lib/i18n/dynamic-labels";
import { formatInr } from "@/lib/calculations/format";
import type { ConservationAction, VerdictRow } from "@/types";

interface VerdictSectionProps {
  verdictTable: VerdictRow[];
  recommendedActions: ConservationAction[];
  appliedActionIds: string[];
  onToggleAction: (actionId: string) => void;
}

const TONE_STYLE: Record<VerdictRow["statusTone"], { cls: string; icon: typeof CheckCircle2 }> = {
  confirmed: { cls: "bg-[#22C55E] text-[#0A0A0A]", icon: CheckCircle2 },
  supported: { cls: "bg-[#FACC15] text-[#0A0A0A]", icon: AlertCircle },
  insufficient: { cls: "bg-[#F4F1EA] text-[#0A0A0A]", icon: ShieldAlert },
};

export function VerdictSection({
  verdictTable,
  recommendedActions,
  appliedActionIds,
  onToggleAction,
}: VerdictSectionProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const dataSourceMode = useInvestigationStore((s) => s.dataSourceMode);
  const normalizedBills = useInvestigationStore((s) => s.normalizedBills);
  const attribution = useInvestigationStore((s) => s.attribution);
  const anomalies = useInvestigationStore((s) => s.anomalies);
  const originalHotelDataset = useInvestigationStore((s) => s.originalHotelDataset);
  const lang = useLanguageStore((s) => s.lang);
  const t = APP_STRINGS[lang].investigation;

  const totalAppliedMonthlyInr = recommendedActions
    .filter((a) => appliedActionIds.includes(a.id))
    .reduce((sum, a) => sum + a.projectedMonthlySavingsInr, 0);

  const currentBill = normalizedBills[normalizedBills.length - 1] ?? null;
  const previousBill =
    normalizedBills.length >= 2 ? normalizedBills[normalizedBills.length - 2] : undefined;
  const buildingName =
    dataSourceMode === "hotel_demo"
      ? originalHotelDataset?.building.name ?? "GreenStay Hotel"
      : "Uploaded Building";

  return (
    <div className="space-y-6">
      {/* Summary Table */}
      <section className="card-brutal-hero overflow-hidden bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#0A0A0A] bg-[#A855F7] px-5 py-3 text-white">
          <h2 className="font-display text-base font-bold uppercase tracking-tight">
            {t.summaryTitle}
          </h2>
          {currentBill && (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="btn-volt inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px]"
            >
              <Send className="h-3.5 w-3.5" />
              {t.reportFinding}
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b-2 border-[#0A0A0A] bg-[#F4F1EA] font-mono uppercase">
              <tr>
                <th className="px-4 py-2.5">{lang === "hi" ? "निष्कर्ष" : "Finding"}</th>
                <th className="px-4 py-2.5">{lang === "hi" ? "स्थिति" : "Status"}</th>
                <th className="px-4 py-2.5">{lang === "hi" ? "प्रमाण" : "Evidence"}</th>
              </tr>
            </thead>
            <tbody>
              {verdictTable.map((row, idx) => {
                const style = TONE_STYLE[row.statusTone];
                const Icon = style.icon;
                return (
                  <tr key={idx} className="border-b border-[#0A0A0A]/20 last:border-b-0">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0A0A0A]">{row.finding}</p>
                      {row.subFindingNote && (
                        <p className="mt-0.5 font-mono text-[10px] text-[#404040]">
                          {row.subFindingNote}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 border-2 border-[#0A0A0A] px-2 py-0.5 font-mono text-[11px] font-bold ${style.cls}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {row.statusLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {row.evidenceIds.map((eid) => (
                          <ExhibitBadge key={eid} id={eid} />
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recommended Actions (generated once, never duplicated) */}
      <section className="card-brutal overflow-hidden bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0A0A0A] bg-[#22C55E] px-5 py-3">
          <div>
            <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
              {t.actionsTitle}
            </h2>
            <p className="font-mono text-[11px] text-[#0A0A0A]/80">
              {t.actionsSubtitle}
            </p>
          </div>
          {appliedActionIds.length > 0 && (
            <span className="border-2 border-[#0A0A0A] bg-white px-2.5 py-1 font-mono text-xs font-bold">
              {lang === "hi" ? "चयनित:" : "Selected:"} {formatInr(totalAppliedMonthlyInr)}
              {lang === "hi" ? "/माह अनुमान" : "/mo est."}
            </span>
          )}
        </div>

        {recommendedActions.length === 0 ? (
          <div className="p-5 font-mono text-xs text-[#404040]">
            {lang === "hi"
              ? "पूरे भवन के CSV में कमरा या उपकरण शेड्यूल शामिल नहीं है। उपकरण-स्तर के उपाय देखने के लिए ग्रीनस्टे होटल डेमो खोलें।"
              : "Whole-building bill CSV does not include appliance or room schedules. Use the GreenStay Hotel demo to explore appliance-level actions."}
          </div>
        ) : (
          <div className="divide-y-2 divide-[#0A0A0A]">
            {recommendedActions.map((action) => {
              const isApplied = appliedActionIds.includes(action.id);
              const actText = translateActionCopy(action, lang);
              return (
                <div
                  key={action.id}
                  className={`flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between ${
                    isApplied ? "bg-[#22C55E]/10" : "bg-white"
                  }`}
                >
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="border-2 border-[#0A0A0A] bg-[#F4F1EA] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                        {action.investmentInr === 0
                          ? lang === "hi"
                            ? "₹0 खर्च"
                            : "₹0 Cost"
                          : `${lang === "hi" ? "निवेश" : "Invest"} ${formatInr(action.investmentInr)}`}
                      </span>
                      <span className="border border-[#0A0A0A] bg-[#FACC15] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                        {translatePaybackLabel(action.paybackMonths, lang, "immediate")}
                      </span>
                      {action.evidenceIds.map((eid) => (
                        <ExhibitBadge key={eid} id={eid} />
                      ))}
                    </div>
                    <h3 className="font-display text-base font-bold uppercase tracking-tight">
                      {actText.title}
                    </h3>
                    <p className="text-xs text-[#0A0A0A] leading-relaxed">{actText.explanation}</p>
                    <p className="font-mono text-[11px] text-[#404040]">{actText.assumptionNote}</p>
                  </div>

                  <div className="flex shrink-0 flex-row items-center gap-4 md:flex-col md:items-end">
                    <div className="text-left md:text-right">
                      <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                        {lang === "hi" ? "अनुमानित मासिक बचत" : "Projected Monthly Savings"}
                      </p>
                      <p className="tabular-nums-mono text-2xl font-bold text-[#0A0A0A]">
                        {formatInr(action.projectedMonthlySavingsInr)}
                      </p>
                      <p className="font-mono text-[11px] text-[#404040]">
                        {action.estimatedMonthlyKwhReduction} {lang === "hi" ? "kWh/माह" : "kWh/mo"} ·{" "}
                        {formatInr(action.projectedAnnualSavingsInr)}
                        {lang === "hi" ? "/वर्ष अनुमान" : "/yr est."}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleAction(action.id)}
                      className={
                        isApplied
                          ? "btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase"
                          : "btn-volt inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                      }
                    >
                      {isApplied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                          <Undo2 className="h-3.5 w-3.5" /> {t.appliedUndo}
                        </>
                      ) : (
                        t.applyAction
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ReportFindingModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        buildingName={buildingName}
        currentBill={currentBill}
        previousBill={previousBill}
        attribution={attribution}
        anomalies={anomalies}
        dataSourceMode={dataSourceMode}
      />
    </div>
  );
}

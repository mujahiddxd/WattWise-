"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UI_COPY } from "@/lib/i18n/translations";
import {
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  Info,
  AlertTriangle,
  CheckCircle2,
  Check,
  Lightbulb,
  Search,
  Scale,
  Zap,
  Building2,
  Target,
  FileText,
  Plug,
} from "lucide-react";
import { formatInr } from "@/lib/calculations/format";
import { TopNav } from "@/components/ui/TopNav";
import { EvidenceDrawer } from "@/components/ui/EvidenceDrawer";
import { ExhibitBadge } from "@/components/ui/ExhibitBadge";
import { ContextualQuestionnaire } from "@/components/questionnaire/ContextualQuestionnaire";
import { AiCouncilGrid } from "./AiCouncilGrid";
import { CouncilWorkflowAnimation } from "./CouncilWorkflowAnimation";
import { VerdictSection } from "./VerdictSection";
import { CausalEvidenceGraph } from "./CausalEvidenceGraph";
import { useInvestigationStore } from "@/store/investigationStore";
import { useLanguageStore } from "@/store/languageStore";
import { APP_STRINGS } from "@/lib/i18n/strings";
import { PAGE_STRINGS } from "@/lib/i18n/page-strings";
import {
  translateActionCopy,
  translateBusinessLoadSummary,
} from "@/lib/i18n/dynamic-labels";
import {
  useActiveInvestigationModel,
  type HotelPageInitialData,
} from "@/lib/hooks/useActiveInvestigationModel";
import type {
  AgentExecutionStatus,
  AgentId,
  InvestigationResult,
  QuestionnaireAnswers,
} from "@/types";

interface InvestigationClientProps {
  initialData: HotelPageInitialData;
}

const INITIAL_STATUSES: Record<AgentId, AgentExecutionStatus> = {
  forensics: "waiting",
  efficiency: "waiting",
  skeptic: "waiting",
  auditor: "waiting",
};

const COMPLETED_STATUSES: Record<AgentId, AgentExecutionStatus> = {
  forensics: "completed",
  efficiency: "completed",
  skeptic: "completed",
  auditor: "completed",
};

export function InvestigationClient({ initialData }: InvestigationClientProps) {
  const router = useRouter();
  const lang = useLanguageStore((s) => s.lang);
  const hi = lang === "hi";
  const ti = APP_STRINGS[lang].investigation;
  const pi = PAGE_STRINGS[lang].investigation;
  const {
    investigationId,
    dataSourceMode,
    bills: activeBills,
    activeAttribution: activeAttr,
    activeAnomalies: activeAnoms,
    activeExhibits,
    activeModel,
    businessLoadCheck,
    availableActions,
    appliedActionIds,
    toggleActionWithOverrides,
  } = useActiveInvestigationModel(initialData, { includeSimulation: false });

  const language = useInvestigationStore((s) => s.language);
  const questionnaireAnswers = useInvestigationStore((s) => s.questionnaireAnswers);
  const investigationResult = useInvestigationStore((s) => s.investigationResult);
  const isInvestigating = useInvestigationStore((s) => s.isInvestigating);
  const saveQuestionnaireAnswers = useInvestigationStore((s) => s.saveQuestionnaireAnswers);
  const setIsInvestigating = useInvestigationStore((s) => s.setIsInvestigating);
  const saveInvestigationResult = useInvestigationStore((s) => s.saveInvestigationResult);
  const startNewInvestigation = useInvestigationStore((s) => s.startNewInvestigation);

  const handleToggleAction = (actionId: string) => {
    const action = investigationResult?.recommendedActions.find((a) => a.id === actionId);
    if (action) {
      toggleActionWithOverrides(action);
    }
  };

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statuses, setStatuses] = useState<Record<AgentId, AgentExecutionStatus>>(
    investigationResult ? COMPLETED_STATUSES : INITIAL_STATUSES
  );
  const prevLanguageRef = useRef(language);
  const copy = UI_COPY[language];
  const [isTranslating, setIsTranslating] = useState(false);
  const [hoveredSummaryCard, setHoveredSummaryCard] = useState<
    "forensics" | "skeptic" | "auditor" | null
  >(null);
  const [deepAnalysisOpen, setDeepAnalysisOpen] = useState(false);

  const latestBill = activeBills[activeBills.length - 1];
  const prevBill = activeBills.length >= 2 ? activeBills[activeBills.length - 2] : null;
  const enteredItemsSummary =
    businessLoadCheck.items.length > 0
      ? businessLoadCheck.items
          .slice(0, 3)
          .map((i) => `${i.quantity}× ${i.name}`)
          .join(", ") +
        (businessLoadCheck.items.length > 3 ? ` +${businessLoadCheck.items.length - 3} more` : "")
      : questionnaireAnswers?.situationDescription?.trim() || "Standard building profile";

  useEffect(() => {
    if (prevLanguageRef.current === language) return;
    prevLanguageRef.current = language;
    if (investigationResult && !isInvestigating && questionnaireAnswers) {
      void handleStartInvestigation(questionnaireAnswers, { skipAnimation: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  useEffect(() => {
    if (investigationResult) {
      setStatuses(COMPLETED_STATUSES);
    } else if (!isInvestigating) {
      setStatuses(INITIAL_STATUSES);
    }
  }, [investigationResult, isInvestigating]);

  const handleStartInvestigation = async (
    answers: QuestionnaireAnswers,
    opts?: { skipAnimation?: boolean }
  ) => {
    if (isInvestigating) return;
    const skipAnimation = Boolean(opts?.skipAnimation);

    setErrorMsg(null);
    saveQuestionnaireAnswers(answers);
    setIsInvestigating(true);
    // Preload next route while all 4 agents process in parallel
    router.prefetch("/savings");

    if (skipAnimation) {
      setIsTranslating(true);
    } else {
      setStatuses({
        forensics: "investigating",
        efficiency: "investigating",
        skeptic: "investigating",
        auditor: "investigating",
      });
    }

    try {
      const updatedExhibits = useInvestigationStore.getState().exhibits;
      const [res] = await Promise.all([
        fetch("/api/investigate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            investigationId,
            dataSourceMode,
            normalizedBills: activeBills,
            attribution: activeAttr,
            anomalies: activeAnoms,
            exhibits: updatedExhibits,
            questionnaireAnswers: answers,
            availableActions,
            language,
          }),
        }),
      ]);

      if (!res.ok) {
        throw new Error(`Investigation endpoint returned HTTP ${res.status}`);
      }

      const data = (await res.json()) as InvestigationResult;
      saveInvestigationResult(data);
      setStatuses(COMPLETED_STATUSES);
      setIsTranslating(false);
      if (skipAnimation) {
        setIsInvestigating(false);
      }
    } catch (err) {
      setIsInvestigating(false);
      setIsTranslating(false);
      setStatuses({
        forensics: "failed",
        efficiency: "failed",
        skeptic: "failed",
        auditor: "failed",
      });
      setErrorMsg(err instanceof Error ? err.message : "Failed to run investigation");
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <TopNav />

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-6 pb-28 md:px-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#404040]">
              {pi.subtitle}
            </p>
            <h1 className="mt-0.5 font-display text-3xl font-bold uppercase tracking-tight">
              {copy.invTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard"
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {copy.invBack}
            </Link>
            {investigationResult && (
              <button
                type="button"
                onClick={startNewInvestigation}
                className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {copy.invNew}
              </button>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="card-brutal flex items-center gap-2 border-t-[6px] border-t-[#FF4D4D] p-4 font-mono text-xs font-bold">
            <AlertTriangle className="h-4 w-4 text-[#FF4D4D]" />
            {errorMsg}
          </div>
        )}

        {/* Phase 4: Questionnaire (shown until Council completes) */}
        {!investigationResult && !isInvestigating && (
          <ContextualQuestionnaire
            appliances={activeModel ? activeModel.appliances : []}
            initialAnswers={questionnaireAnswers}
            isInvestigating={isInvestigating}
            onStartInvestigation={handleStartInvestigation}
          />
        )}

        {/* Execution Mode Banner */}
        {investigationResult && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 border-2 border-[#0A0A0A] px-4 py-2.5 font-mono text-xs shadow-[3px_3px_0px_#0A0A0A] ${
              investigationResult.executionMode === "live_ai"
                ? "bg-[#22C55E] text-[#0A0A0A]"
                : "bg-[#FFF3C4] text-[#0A0A0A]"
            }`}
          >
            <span className="inline-flex items-center gap-2 font-bold uppercase">
              <Info className="h-4 w-4" />
              {investigationResult.providerLabel}
            </span>
            <span className="text-[11px] text-[#0A0A0A]">{pi.clickExhibitBadge}</span>
          </div>
        )}

        {/* Animated 4-AI parallel pipeline on initial run; quiet translating pill on language switch */}
        {isInvestigating && !isTranslating && (
          <CouncilWorkflowAnimation
            statuses={statuses}
            onVerifiedComplete={() => setIsInvestigating(false)}
          />
        )}
        {isTranslating && (
          <div className="card-brutal flex items-center gap-2.5 bg-[#FFF3C4] px-4 py-3 font-mono text-xs font-bold">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0A0A0A] animate-ping" />
            {hi
              ? "चयनित भाषा में उत्तर अपडेट हो रहा है..."
              : "Updating answer in selected language..."}
          </div>
        )}

        {/* Quick Answer + Top Actions first, Deep Analysis collapsed below */}
        {investigationResult && (!isInvestigating || isTranslating) && (
          <>
            <section className="card-brutal-hero overflow-hidden bg-white">
              <div className="flex items-center gap-2 border-b-[3px] border-[#0A0A0A] bg-[#22C55E] px-5 py-3">
                <CheckCircle2 className="h-5 w-5 text-[#0A0A0A]" />
                <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
                  {copy.invQuickAnswer}
                </h2>
              </div>
              <div className="space-y-4 p-5">
                <p className="text-base font-semibold leading-relaxed text-[#0A0A0A]">
                  {investigationResult.agents.auditor.summary}
                </p>
                {questionnaireAnswers && !questionnaireAnswers.skipped && (
                  <div className="rounded-xl border border-[#0A0A0A]/20 bg-[#F4F1EA] p-3 text-xs text-[#404040]">
                    <span className="font-mono font-bold uppercase text-[#0A0A0A]">
                      {hi ? "आपकी दी गई जानकारी: " : "Your Context Included: "}
                    </span>
                    {questionnaireAnswers.situationDescription?.trim()
                      ? `"${questionnaireAnswers.situationDescription.trim()}"`
                      : hi
                        ? "चुने गए भवन विवरण"
                        : "Selected building tags"}
                    {questionnaireAnswers.equipmentItems &&
                      questionnaireAnswers.equipmentItems.length > 0 && (
                        <span>
                          {" · "}
                          {questionnaireAnswers.equipmentItems
                            .map(
                              (e) =>
                                `${e.name} (${e.count ?? 1}x, ${e.previousDailyHours}→${e.currentDailyHours}h)`
                            )
                            .join(", ")}
                        </span>
                      )}
                  </div>
                )}

                {/* Equipment & Per-Flat Wattage Check Result */}
                {businessLoadCheck.items.length > 0 && (
                  <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3.5 font-mono text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold uppercase text-[#0A0A0A]">
                        {pi.wattageCheckTitle}
                        {questionnaireAnswers?.businessTypeLabel?.trim()
                          ? ` (${questionnaireAnswers.businessTypeLabel.trim()})`
                          : ""}
                      </span>
                      <span className="border border-[#0A0A0A] bg-[#FACC15] px-2 py-0.5 text-[10px] font-bold">
                        {pi.explainedBadge(businessLoadCheck.explainedPct)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#0A0A0A]">
                      {translateBusinessLoadSummary(businessLoadCheck, lang)}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      <span className="border border-[#0A0A0A] bg-white px-2 py-1 text-[10px]">
                        {pi.connectedLabel}{" "}
                        <strong>{businessLoadCheck.totalConnectedWatts.toLocaleString("en-IN")} W</strong>
                      </span>
                      <span className="border border-[#0A0A0A] bg-white px-2 py-1 text-[10px]">
                        {pi.perUnitLabel}{" "}
                        <strong>
                          {businessLoadCheck.perUnitActualWattsAvg.toLocaleString("en-IN")} W
                        </strong>{" "}
                        ({businessLoadCheck.perUnitActualDailyKwh} {hi ? "kWh/दिन" : "kWh/d"})
                      </span>
                      {businessLoadCheck.items.slice(0, 3).map((item) => (
                        <span
                          key={item.id}
                          className="border border-[#0A0A0A] bg-white px-2 py-1 text-[10px]"
                        >
                          {item.quantity}× {item.name}:{" "}
                          <strong>{item.dailyKwh} {hi ? "kWh/दिन" : "kWh/d"}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Top Immediate Actions -> Draft Savings Plan */}
                {availableActions.length > 0 && (
                  <div className="space-y-2.5 border-t-2 border-[#0A0A0A]/15 pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold uppercase text-[#404040]">
                        {pi.topActionsTitle}
                      </span>
                      <span className="font-mono text-[11px] text-[#404040]">
                        {pi.selectedForPlan(appliedActionIds.length)}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                      {availableActions.slice(0, 3).map((act) => {
                        const isSelected = appliedActionIds.includes(act.id);
                        return (
                          <div
                            key={act.id}
                            className={`flex flex-col justify-between gap-3 border-2 border-[#0A0A0A] p-3 ${
                              isSelected ? "bg-[#22C55E]/15" : "bg-[#FFFDF7]"
                            }`}
                          >
                            <div className="space-y-1">
                              <span className="inline-block border border-[#0A0A0A] bg-[#FACC15] px-1.5 py-0.5 font-mono text-[10px] font-bold">
                                {act.investmentInr === 0
                                  ? pi.zeroCost
                                  : `${pi.costPrefix} ${formatInr(act.investmentInr)}`}
                              </span>
                              <p className="font-display text-xs font-bold leading-snug text-[#0A0A0A]">
                                {translateActionCopy(act, lang).title}
                              </p>
                              <p className="font-mono text-[11px] font-bold text-[#22C55E]">
                                {pi.estPrefix} +{formatInr(act.projectedMonthlySavingsInr)}{hi ? "/माह" : "/mo"}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleActionWithOverrides(act)}
                              className={
                                isSelected
                                  ? "btn-secondary inline-flex w-full items-center justify-center gap-1 py-1.5 text-[10px] uppercase"
                                  : "btn-volt w-full py-1.5 text-[10px]"
                              }
                            >
                              {isSelected ? (
                                <>
                                  <Check className="h-3 w-3 text-[#22C55E]" />
                                  {pi.inSavingsPlan}
                                </>
                              ) : (
                                pi.addToSavingsPlan
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0A0A0A]/15 pt-3">
                  {dataSourceMode === "hotel_demo" || activeModel ? (
                    <Link
                      href="/digital-twin"
                      className="inline-flex items-center gap-2.5 rounded-full border-2 border-[#0A0A0A] bg-[#3B82F6] px-6 py-3 font-display text-sm font-bold uppercase tracking-wide text-white shadow-[4px_4px_0px_#0A0A0A] transition-transform hover:-translate-y-0.5 hover:bg-[#2563EB] active:translate-y-0"
                    >
                      <Building2 className="h-5 w-5 shrink-0" />
                      <span>{pi.inspect3d}</span>
                      <ArrowRight className="h-4 w-4 shrink-0" />
                    </Link>
                  ) : (
                    <span className="font-mono text-xs text-[#404040]">
                      {pi.readyPrompt}
                    </span>
                  )}
                  <Link
                    href="/savings"
                    className="btn-volt inline-flex items-center gap-2 px-5 py-2.5 text-sm"
                  >
                    <Target className="h-4 w-4" />
                    {pi.draftMyPlan}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                {/* Structured 3-Column Utility Bill + 1-to-1 Point-to-Point Wires */}
                <div className="space-y-0">
                  <div className="overflow-hidden rounded-2xl border-2 border-[#0A0A0A] bg-[#FFFDF7] shadow-[4px_4px_0px_#0A0A0A]">
                    {/* Utility Bill Top Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-dashed border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <FileText className="h-4 w-4 text-[#0A0A0A]" />
                        <span className="font-display text-sm font-bold uppercase tracking-wider text-[#0A0A0A]">
                          {hi ? "बिजली बिल · " : "Electricity Bill · "}
                          {latestBill ? latestBill.billLabel : hi ? "वर्तमान अवधि" : "Current Period"}
                        </span>
                        {latestBill?.consumerNumber && (
                          <span className="border border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#0A0A0A]">
                            {hi ? "उपभोक्ता #" : "Consumer #"}{latestBill.consumerNumber}
                          </span>
                        )}
                        <span className="border border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0A0A0A]">
                          {latestBill?.tariffCategory || (hi ? "कमर्शियल LT" : "Commercial LT")}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase text-[#262626]">
                          {hi ? "कुल देय राशि:" : "Total Payable:"}
                        </span>
                        <span className="font-display text-lg font-bold text-[#0A0A0A]">
                          {latestBill ? formatInr(latestBill.totalBillInr) : "—"}
                        </span>
                        {prevBill && latestBill && (
                          <span className="font-mono text-xs font-bold text-[#991B1B]">
                            ({latestBill.totalBillInr >= prevBill.totalBillInr ? "+" : ""}
                            {formatInr(latestBill.totalBillInr - prevBill.totalBillInr)}{" "}
                            {hi ? "बनाम" : "vs"} {prevBill.billLabel})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 3 Aligned Bill Evidence Columns (directly above the 3 cards below) */}
                    <div className="grid grid-cols-1 divide-y-2 divide-dashed divide-[#0A0A0A]/25 font-mono text-xs md:grid-cols-3 md:divide-x-2 md:divide-y-0">
                      {/* Column 1: Billing & Meter -> WHAT HAPPENED */}
                      <div
                        onMouseEnter={() => setHoveredSummaryCard("forensics")}
                        onMouseLeave={() => setHoveredSummaryCard(null)}
                        className={`flex flex-col justify-between p-4 transition-colors ${
                          hoveredSummaryCard === "forensics" ? "bg-[#DBEAFE]" : "hover:bg-[#EFF6FF]"
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                              {hi ? "A · बिल और मीटर" : "A · Billing & Meter"}
                            </span>
                            <span className="h-2.5 w-2.5 rounded-full border border-[#0A0A0A] bg-[#3B82F6]" />
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-[#404040]">{hi ? "अवधि:" : "Period:"}</span>
                            <span className="font-bold text-[#0A0A0A]">
                              {latestBill ? `${latestBill.startDate} → ${latestBill.endDate}` : "—"}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-[#404040]">{hi ? "दिन:" : "Days:"}</span>
                            <span className="font-bold text-[#0A0A0A]">
                              {latestBill
                                ? `${latestBill.billingDays}${hi ? " दिन" : "d"}${
                                    prevBill
                                      ? ` (${latestBill.billingDays - prevBill.billingDays >= 0 ? "+" : ""}${
                                          latestBill.billingDays - prevBill.billingDays
                                        }${hi ? " दिन बनाम " : "d vs "}${prevBill.billLabel})`
                                      : ""
                                  }`
                                : "—"}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-[#404040]">{hi ? "यूनिट:" : "Units:"}</span>
                            <span className="font-bold text-[#0A0A0A]">
                              {latestBill
                                ? `${latestBill.totalKwh.toLocaleString("en-IN")} kWh (${latestBill.dailyKwh} ${hi ? "kWh/दिन" : "kWh/d"})`
                                : "—"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Column 2: Reported Load -> REALITY CHECK */}
                      <div
                        onMouseEnter={() => setHoveredSummaryCard("skeptic")}
                        onMouseLeave={() => setHoveredSummaryCard(null)}
                        className={`flex flex-col justify-between p-4 transition-colors ${
                          hoveredSummaryCard === "skeptic" ? "bg-[#FFEDD5]" : "hover:bg-[#FFF7ED]"
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#C2410C]">
                              <Plug className="h-3 w-3" />
                              {hi ? "B · आपका बताया लोड" : "B · Your Reported Load"}
                            </span>
                            <span className="h-2.5 w-2.5 rounded-full border border-[#0A0A0A] bg-[#FB923C]" />
                          </div>
                          <p className="font-bold leading-snug text-[#0A0A0A]">
                            {enteredItemsSummary}
                          </p>
                          <div className="flex justify-between gap-2">
                            <span className="text-[#404040]">{hi ? "अनुमानित हिस्सा:" : "Est. Share:"}</span>
                            <span className="font-bold text-[#0A0A0A]">
                              {businessLoadCheck.items.length > 0
                                ? `~${businessLoadCheck.explainedPct}% (${businessLoadCheck.modeledDailyKwh} ${hi ? "kWh/दिन" : "kWh/d"})`
                                : hi
                                  ? "केवल संदर्भ"
                                  : "Context only"}
                            </span>
                          </div>
                          <p className="text-[10px] font-medium text-[#404040]">
                            {hi
                              ? "स्वयं दर्ज जानकारी (प्रत्यक्ष सब-मीटर नहीं)"
                              : "Self-reported input (not direct sub-meter)"}
                          </p>
                        </div>
                      </div>

                      {/* Column 3: Charges Breakdown -> WHAT TO DO FIRST */}
                      <div
                        onMouseEnter={() => setHoveredSummaryCard("auditor")}
                        onMouseLeave={() => setHoveredSummaryCard(null)}
                        className={`flex flex-col justify-between p-4 transition-colors ${
                          hoveredSummaryCard === "auditor" ? "bg-[#DCFCE7]" : "hover:bg-[#F0FDF4]"
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#15803D]">
                              {hi ? "C · शुल्क और कारण" : "C · Charges & Drivers"}
                            </span>
                            <span className="h-2.5 w-2.5 rounded-full border border-[#0A0A0A] bg-[#22C55E]" />
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-[#404040]">{hi ? "प्रभावी दर:" : "Eff. Rate:"}</span>
                            <span className="font-bold text-[#0A0A0A]">
                              {latestBill ? `${formatInr(latestBill.effectiveRatePerKwh)}/kWh` : "—"}
                            </span>
                          </div>
                          {activeAttr ? (
                            <>
                              <div className="flex justify-between gap-2">
                                <span className="text-[#404040]">{hi ? "अतिरिक्त दिन:" : "Extra Days:"}</span>
                                <span className="font-bold text-[#0A0A0A]">
                                  {formatInr(activeAttr.billingPeriodImpactInr)}
                                </span>
                              </div>
                              <div className="flex justify-between gap-2">
                                <span className="text-[#404040]">{hi ? "दैनिक खपत:" : "Daily Usage:"}</span>
                                <span className="font-bold text-[#0A0A0A]">
                                  {formatInr(activeAttr.usageIncreaseImpactInr)}
                                </span>
                              </div>
                            </>
                          ) : (
                            <p className="text-[11px] font-medium text-[#404040]">
                              {hi
                                ? "मीटर और टैरिफ़ डेटा से प्राथमिक उपाय"
                                : "Prioritized actions from meter & tariff data"}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Direct 1-to-1 Point-to-Point Dashed Wires (Desktop) */}
                  <div className="hidden h-12 w-full md:block" aria-hidden="true">
                    <svg
                      className="h-full w-full overflow-visible"
                      viewBox="0 0 900 48"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M 150 0 L 150 48"
                        fill="none"
                        stroke={hoveredSummaryCard === "forensics" ? "#3B82F6" : "#0A0A0A"}
                        strokeWidth={hoveredSummaryCard === "forensics" ? 3.5 : 2}
                        strokeDasharray="6 5"
                        strokeOpacity={hoveredSummaryCard && hoveredSummaryCard !== "forensics" ? 0.3 : 1}
                      />
                      <path
                        d="M 450 0 L 450 48"
                        fill="none"
                        stroke={hoveredSummaryCard === "skeptic" ? "#EA580C" : "#0A0A0A"}
                        strokeWidth={hoveredSummaryCard === "skeptic" ? 3.5 : 2}
                        strokeDasharray="6 5"
                        strokeOpacity={hoveredSummaryCard && hoveredSummaryCard !== "skeptic" ? 0.3 : 1}
                      />
                      <path
                        d="M 750 0 L 750 48"
                        fill="none"
                        stroke={hoveredSummaryCard === "auditor" ? "#16A34A" : "#0A0A0A"}
                        strokeWidth={hoveredSummaryCard === "auditor" ? 3.5 : 2}
                        strokeDasharray="6 5"
                        strokeOpacity={hoveredSummaryCard && hoveredSummaryCard !== "auditor" ? 0.3 : 1}
                      />
                      <circle cx="150" cy="2" r="4.5" fill="#3B82F6" stroke="#0A0A0A" strokeWidth="1.5" />
                      <circle cx="450" cy="2" r="4.5" fill="#FB923C" stroke="#0A0A0A" strokeWidth="1.5" />
                      <circle cx="750" cy="2" r="4.5" fill="#22C55E" stroke="#0A0A0A" strokeWidth="1.5" />
                      <circle cx="150" cy="46" r="4.5" fill="#3B82F6" stroke="#0A0A0A" strokeWidth="1.5" />
                      <circle cx="450" cy="46" r="4.5" fill="#FB923C" stroke="#0A0A0A" strokeWidth="1.5" />
                      <circle cx="750" cy="46" r="4.5" fill="#22C55E" stroke="#0A0A0A" strokeWidth="1.5" />
                    </svg>
                  </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {/* Card 1: What Happened (Forensics) */}
                  <div
                    onMouseEnter={() => setHoveredSummaryCard("forensics")}
                    onMouseLeave={() => setHoveredSummaryCard(null)}
                    className="relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#0A0A0A] p-5 shadow-[4px_4px_0px_#0A0A0A] ring-1 ring-inset ring-white/80 backdrop-blur-xl transition-transform hover:-translate-y-0.5"
                    style={{
                      background:
                        "radial-gradient(circle at 18% 15%, rgba(59,130,246,0.22), rgba(255,255,255,0.78) 65%)",
                    }}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#3B82F6] text-white">
                          <Search className="h-4 w-4" />
                        </span>
                        <h3 className="font-display text-sm font-bold uppercase tracking-tight text-[#0A0A0A]">
                          {copy.invWhatHappened}
                        </h3>
                      </div>
                      <ul className="space-y-2 text-sm leading-relaxed text-[#0A0A0A]">
                        {investigationResult.agents.forensics.bullets
                          .slice(0, 2)
                          .map((b, i) => (
                            <li key={i} className="flex gap-2">
                              <span className="font-bold">•</span>
                              <span>{b.text}</span>
                            </li>
                          ))}
                      </ul>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#0A0A0A]/15 pt-2.5">
                      {Array.from(
                        new Set(
                          investigationResult.agents.forensics.bullets
                            .slice(0, 2)
                            .flatMap((b) => b.evidenceIds)
                        )
                      )
                        .slice(0, 3)
                        .map((eid) => (
                          <ExhibitBadge key={eid} id={eid} />
                        ))}
                    </div>
                  </div>

                  {/* Card 2: Reality Check (Skeptic) */}
                  <div
                    onMouseEnter={() => setHoveredSummaryCard("skeptic")}
                    onMouseLeave={() => setHoveredSummaryCard(null)}
                    className="relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#0A0A0A] p-5 shadow-[4px_4px_0px_#0A0A0A] ring-1 ring-inset ring-white/80 backdrop-blur-xl transition-transform hover:-translate-y-0.5"
                    style={{
                      background:
                        "radial-gradient(circle at 18% 15%, rgba(251,146,60,0.24), rgba(255,255,255,0.78) 65%)",
                    }}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#FB923C] text-[#0A0A0A]">
                          <Scale className="h-4 w-4" />
                        </span>
                        <h3 className="font-display text-sm font-bold uppercase tracking-tight text-[#0A0A0A]">
                          {copy.invRealityCheck}
                        </h3>
                      </div>
                      <ul className="space-y-2 text-sm leading-relaxed text-[#0A0A0A]">
                        {investigationResult.agents.skeptic.bullets
                          .slice(0, 2)
                          .map((b, i) => (
                            <li key={i} className="flex gap-2">
                              <span className="font-bold">•</span>
                              <span>{b.text}</span>
                            </li>
                          ))}
                      </ul>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#0A0A0A]/15 pt-2.5">
                      {Array.from(
                        new Set(
                          investigationResult.agents.skeptic.bullets
                            .slice(0, 2)
                            .flatMap((b) => b.evidenceIds)
                        )
                      )
                        .slice(0, 3)
                        .map((eid) => (
                          <ExhibitBadge key={eid} id={eid} />
                        ))}
                    </div>
                  </div>

                  {/* Card 3: What to Do First (Chief Auditor) */}
                  <div
                    onMouseEnter={() => setHoveredSummaryCard("auditor")}
                    onMouseLeave={() => setHoveredSummaryCard(null)}
                    className="relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#0A0A0A] p-5 shadow-[4px_4px_0px_#0A0A0A] ring-1 ring-inset ring-white/80 backdrop-blur-xl transition-transform hover:-translate-y-0.5"
                    style={{
                      background:
                        "radial-gradient(circle at 18% 15%, rgba(34,197,94,0.22), rgba(255,255,255,0.78) 65%)",
                    }}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#22C55E] text-[#0A0A0A]">
                          <Zap className="h-4 w-4" />
                        </span>
                        <h3 className="font-display text-sm font-bold uppercase tracking-tight text-[#0A0A0A]">
                          {copy.invWhatToDo}
                        </h3>
                      </div>
                      <ul className="space-y-2 text-sm leading-relaxed text-[#0A0A0A]">
                        {availableActions.length > 0
                          ? availableActions.slice(0, 2).map((act) => (
                              <li key={act.id} className="flex gap-2">
                                <span className="font-bold">•</span>
                                <span>
                                  <strong>{translateActionCopy(act, lang).title}</strong>{" "}
                                  <span className="font-mono text-xs font-bold text-[#15803D]">
                                    ({hi ? "अनुमानित" : "est."} +{formatInr(act.projectedMonthlySavingsInr)}{hi ? "/माह" : "/mo"}
                                    {act.investmentInr === 0 ? (hi ? ", ₹0 खर्च" : ", ₹0 cost") : ""})
                                  </span>
                                </span>
                              </li>
                            ))
                          : investigationResult.agents.auditor.bullets
                              .slice(0, 2)
                              .map((b, i) => (
                                <li key={i} className="flex gap-2">
                                  <span className="font-bold">•</span>
                                  <span>{b.text}</span>
                                </li>
                              ))}
                      </ul>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#0A0A0A]/15 pt-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {Array.from(
                          new Set(
                            investigationResult.agents.auditor.bullets
                              .slice(0, 2)
                              .flatMap((b) => b.evidenceIds)
                          )
                        )
                          .slice(0, 3)
                          .map((eid) => (
                            <ExhibitBadge key={eid} id={eid} />
                          ))}
                      </div>
                      <Link
                        href="/savings"
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase underline hover:text-[#22C55E]"
                      >
                        <Lightbulb className="h-3 w-3" />
                        {hi ? "बचत योजना →" : "Savings →"}
                      </Link>
                    </div>
                  </div>
                </div>
                </div>
              </div>
            </section>

            <details
              className="card-brutal bg-white"
              open={deepAnalysisOpen}
              onToggle={(e) => setDeepAnalysisOpen(e.currentTarget.open)}
            >
              <summary className="cursor-pointer select-none px-5 py-3.5 font-display text-sm font-bold uppercase tracking-tight hover:bg-[#F4F1EA]">
                {pi.deepAnalysisSummary}
              </summary>
              <div className="space-y-6 border-t-2 border-[#0A0A0A] bg-[#F4F1EA]/50 p-5">
                <AiCouncilGrid agents={investigationResult.agents} statuses={statuses} />

                <VerdictSection
                  verdictTable={investigationResult.verdictTable}
                  recommendedActions={investigationResult.recommendedActions}
                  appliedActionIds={appliedActionIds}
                  onToggleAction={handleToggleAction}
                />

                {activeAttr && deepAnalysisOpen && (
                  <CausalEvidenceGraph attribution={activeAttr} anomalies={activeAnoms} />
                )}
              </div>
            </details>
          </>
        )}
      </main>

      <EvidenceDrawer />
    </div>
  );
}

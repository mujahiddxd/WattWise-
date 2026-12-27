"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  RotateCcw,
  ArrowLeft,
  Info,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  ArrowRight,
  Target,
  Check,
  Building2,
} from "lucide-react";
import { formatInr } from "@/lib/calculations/format";
import { TopNav } from "@/components/ui/TopNav";
import { EvidenceDrawer } from "@/components/ui/EvidenceDrawer";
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
  const lang = useLanguageStore((s) => s.lang);
  const ti = APP_STRINGS[lang].investigation;
  const pi = PAGE_STRINGS[lang].investigation;
  const {
    investigationId,
    dataSourceMode,
    bills: activeBills,
    actualBilledDailyKwh,
    ratePerKwh,
    activeAttribution: activeAttr,
    activeAnomalies: activeAnoms,
    activeExhibits,
    activeModel,
    businessLoadCheck,
    availableActions,
    appliedActionIds,
    toggleActionWithOverrides,
  } = useActiveInvestigationModel(initialData, { includeSimulation: false });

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

  useEffect(() => {
    if (investigationResult) {
      setStatuses(COMPLETED_STATUSES);
    } else if (!isInvestigating) {
      setStatuses(INITIAL_STATUSES);
    }
  }, [investigationResult, isInvestigating]);

  const handleStartInvestigation = async (answers: QuestionnaireAnswers) => {
    if (isInvestigating) return;

    setErrorMsg(null);
    saveQuestionnaireAnswers(answers);
    setIsInvestigating(true);
    setStatuses({
      forensics: "investigating",
      efficiency: "investigating",
      skeptic: "waiting",
      auditor: "waiting",
    });

    const t1 = window.setTimeout(() => {
      setStatuses({
        forensics: "completed",
        efficiency: "completed",
        skeptic: "investigating",
        auditor: "waiting",
      });
    }, 2200);

    const t2 = window.setTimeout(() => {
      setStatuses({
        forensics: "completed",
        efficiency: "completed",
        skeptic: "completed",
        auditor: "investigating",
      });
    }, 4600);

    const minDelay = new Promise((resolve) => window.setTimeout(resolve, 7200));

    try {
      const updatedExhibits = useInvestigationStore.getState().exhibits;
      const [res] = await Promise.all([
        fetch("/api/investigate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            investigationId,
            dataSourceMode,
            language: lang,
            normalizedBills: activeBills,
            attribution: activeAttr,
            anomalies: activeAnoms,
            exhibits: updatedExhibits,
            questionnaireAnswers: answers,
            availableActions,
          }),
        }),
        minDelay,
      ]);

      window.clearTimeout(t1);
      window.clearTimeout(t2);

      if (!res.ok) {
        throw new Error(`Investigation endpoint returned HTTP ${res.status}`);
      }

      const data = (await res.json()) as InvestigationResult;
      saveInvestigationResult(data);
      setStatuses(COMPLETED_STATUSES);
    } catch (err) {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      setIsInvestigating(false);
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

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 md:px-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#404040]">
              {pi.subtitle}
            </p>
            <h1 className="mt-0.5 font-display text-3xl font-bold uppercase tracking-tight">
              {ti.heading}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard"
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {ti.backToOverview}
            </Link>
            {investigationResult && (
              <button
                type="button"
                onClick={startNewInvestigation}
                className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {ti.startNew}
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
            actualBilledDailyKwh={actualBilledDailyKwh}
            ratePerKwh={ratePerKwh}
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

        {/* Animated 4-AI handoff while reviewers are collaborating */}
        {isInvestigating && !investigationResult && (
          <CouncilWorkflowAnimation statuses={statuses} />
        )}

        {/* Quick Answer + Top Actions first, Deep Analysis collapsed below */}
        {investigationResult && (
          <>
            <section className="card-brutal-hero overflow-hidden bg-white">
              <div className="flex items-center gap-2 border-b-[3px] border-[#0A0A0A] bg-[#22C55E] px-5 py-3">
                <CheckCircle2 className="h-5 w-5 text-[#0A0A0A]" />
                <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
                  {pi.quickAnswerTitle}
                </h2>
              </div>
              <div className="space-y-4 p-5">
                <p className="text-base font-semibold leading-relaxed text-[#0A0A0A]">
                  {investigationResult.agents.auditor.summary}
                </p>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="flex items-start gap-2.5 border border-[#0A0A0A]/20 bg-[#F4F1EA] p-3 text-sm">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" />
                    <span>{investigationResult.agents.forensics.summary}</span>
                  </div>
                  <div className="flex items-start gap-2.5 border border-[#0A0A0A]/20 bg-[#FFFDF7] p-3 text-sm">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#A855F7]" />
                    <span>{investigationResult.agents.efficiency.summary}</span>
                  </div>
                </div>

                {/* Equipment & Per-Flat Wattage Check Result */}
                {businessLoadCheck.items.length > 0 && (
                  <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3.5 font-mono text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold uppercase text-[#0A0A0A]">
                        {pi.wattageCheckTitle} (
                        {questionnaireAnswers?.businessTypeLabel?.trim() || "—"})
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
                        <strong>{businessLoadCheck.perUnitActualWattsAvg} W</strong> ({businessLoadCheck.perUnitActualDailyKwh} kWh/d)
                      </span>
                      {businessLoadCheck.items.slice(0, 3).map((item) => (
                        <span
                          key={item.id}
                          className="border border-[#0A0A0A] bg-white px-2 py-1 text-[10px]"
                        >
                          {item.quantity}× {item.name}: <strong>{item.dailyKwh} kWh/d</strong>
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
                                {pi.estPrefix} +{formatInr(act.projectedMonthlySavingsInr)}/mo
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
                      className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase"
                    >
                      <Building2 className="h-3.5 w-3.5" />
                      {pi.inspect3d}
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
              </div>
            </section>

            <details className="card-brutal bg-white">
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

                {activeAttr && <CausalEvidenceGraph attribution={activeAttr} anomalies={activeAnoms} />}
              </div>
            </details>
          </>
        )}
      </main>

      <EvidenceDrawer />
    </div>
  );
}

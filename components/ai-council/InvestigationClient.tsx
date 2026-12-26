"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RotateCcw, ArrowLeft, Info, AlertTriangle } from "lucide-react";
import { TopNav } from "@/components/ui/TopNav";
import { EvidenceDrawer } from "@/components/ui/EvidenceDrawer";
import { ContextualQuestionnaire } from "@/components/questionnaire/ContextualQuestionnaire";
import { AiCouncilGrid } from "./AiCouncilGrid";
import { VerdictSection } from "./VerdictSection";
import { CausalEvidenceGraph } from "./CausalEvidenceGraph";
import { useInvestigationStore } from "@/store/investigationStore";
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
  const {
    investigationId,
    dataSourceMode,
    bills: activeBills,
    activeAttribution: activeAttr,
    activeAnomalies: activeAnoms,
    activeExhibits,
    activeModel,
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
      skeptic: "investigating",
      auditor: "waiting",
    });

    try {
      const updatedExhibits = useInvestigationStore.getState().exhibits;
      const res = await fetch("/api/investigate", {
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
        }),
      });

      if (!res.ok) {
        throw new Error(`Investigation endpoint returned HTTP ${res.status}`);
      }

      const data = (await res.json()) as InvestigationResult;
      saveInvestigationResult(data);
      setStatuses(COMPLETED_STATUSES);
    } catch (err) {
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
              Phases 4–6 · Contextual Input · 4-Agent Council · Causal Graph
            </p>
            <h1 className="mt-0.5 font-display text-3xl font-bold uppercase tracking-tight">
              Bill Investigation
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard"
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Overview
            </Link>
            {investigationResult && (
              <button
                type="button"
                onClick={startNewInvestigation}
                className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Start New Investigation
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

        {/* Execution Mode Banner (strict honesty: never silently fake live AI) */}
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
            <span className="text-[11px] text-[#0A0A0A]">
              Run ID: {investigationResult.runId} · Stripped hallucinated citations:{" "}
              <strong>{investigationResult.strippedCitationCount}</strong> · Exhibits:{" "}
              <strong>{Object.keys(activeExhibits).length}</strong>
            </span>
          </div>
        )}

        {/* Phase 5: 4-Member AI Council Grid */}
        {(isInvestigating || investigationResult) && (
          <AiCouncilGrid agents={investigationResult?.agents} statuses={statuses} />
        )}

        {/* Phase 6: Verdict Table, Causal Evidence Graph, Recommended Actions */}
        {investigationResult && (
          <>
            {activeAttr ? (
              <CausalEvidenceGraph attribution={activeAttr} anomalies={activeAnoms} />
            ) : (
              <div className="card-brutal border-t-[6px] border-t-[#3B82F6] bg-white p-4 font-mono text-xs">
                <strong>Single-Period Upload:</strong> Add at least 2 billing periods on the{" "}
                <Link href="/dashboard?upload=1" className="font-bold underline">
                  Overview Dashboard
                </Link>{" "}
                to render period-over-period Rupee Attribution and the Causal Evidence Graph.
              </div>
            )}

            <VerdictSection
              verdictTable={investigationResult.verdictTable}
              recommendedActions={investigationResult.recommendedActions}
              appliedActionIds={appliedActionIds}
              onToggleAction={handleToggleAction}
            />
          </>
        )}
      </main>

      <EvidenceDrawer />
    </div>
  );
}

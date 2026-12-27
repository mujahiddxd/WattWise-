import { NextResponse } from "next/server";
import type {
  AgentFinding,
  ConservationAction,
  DetectedAnomaly,
  ExhibitMap,
  InvestigationResult,
  NormalizedBillRecord,
  AttributionResult,
} from "@/types";
import { InvestigateRequestSchema } from "@/lib/ai/schemas";
import { detectLlmConfig } from "@/lib/ai/llm-client";
import { runForensicsAgent } from "@/lib/ai/forensics";
import { runEfficiencyAgent } from "@/lib/ai/efficiency";
import { runSkepticAgent } from "@/lib/ai/skeptic";
import { runAuditorAgent } from "@/lib/ai/auditor";
import { LANGUAGE_OPTIONS } from "@/lib/i18n/translations";
import {
  buildFallbackAgentFindings,
  buildFallbackVerdictTable,
} from "@/lib/ai/fallback";
import {
  checkBusinessLoadAgainstBill,
  extractEquipmentFromQuestionnaire,
} from "@/lib/calculations/business-load-check";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = InvestigateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid investigation request", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const exhibits = input.exhibits as ExhibitMap;
    const normalizedBills = input.normalizedBills as NormalizedBillRecord[];
    const attribution = (input.attribution ?? null) as AttributionResult | null;
    const anomalies = input.anomalies as DetectedAnomaly[];
    const availableActions = input.availableActions as ConservationAction[];
    const latestBill = normalizedBills[normalizedBills.length - 1];
    const extractedAppliances = extractEquipmentFromQuestionnaire(input.questionnaireAnswers);
    const businessLoadCheck = checkBusinessLoadAgainstBill({
      enteredAppliances: extractedAppliances,
      unitCount: input.questionnaireAnswers?.roomCount,
      actualBilledDailyKwh: latestBill?.dailyKwh ?? 0,
      ratePerKwh: latestBill?.effectiveRatePerKwh ?? 10,
      daysPerMonth: latestBill?.billingDays ?? 30,
    });

    const fallbackCtx = {
      dataSourceMode: input.dataSourceMode,
      normalizedBills,
      attribution,
      anomalies,
      exhibits,
      questionnaireAnswers: input.questionnaireAnswers,
      businessLoadCheck,
      availableActions,
    };

    const runId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const verdictTable = buildFallbackVerdictTable(fallbackCtx);
    const fallbackAgents = buildFallbackAgentFindings(fallbackCtx);

    const llmConfig = detectLlmConfig();
    if (!llmConfig) {
      const response: InvestigationResult = {
        investigationId: input.investigationId,
        runId,
        executionMode:
          input.dataSourceMode === "hotel_demo" ? "demo_fallback" : "calculation_fallback",
        providerLabel:
          input.dataSourceMode === "hotel_demo"
            ? "Precomputed Demo Investigation (No LLM API Key)"
            : "Calculation-Based Summary (No LLM API Key)",
        fallbackReason:
          "No GEMINI_API_KEY, GROQ_API_KEY, or OPENAI_API_KEY found in environment. Displaying deterministic evidence-grounded findings transparently.",
        generatedAt: new Date().toISOString(),
        agents: fallbackAgents,
        verdictTable,
        recommendedActions: availableActions,
        strippedCitationCount: 0,
      };
      return NextResponse.json(response);
    }

    // Live AI Council execution order:
    // 1. Forensics + Efficiency concurrently
    // 2. Skeptic
    // 3. Chief Auditor
    const responseLanguage =
      LANGUAGE_OPTIONS.find((l) => l.code === input.language)?.aiName ?? "English";

    const summaryJson = JSON.stringify({
      RESPONSE_LANGUAGE: responseLanguage,
      AVAILABLE_EXHIBIT_IDS: Object.keys(exhibits),
      dataSourceMode: input.dataSourceMode,
      attribution,
      anomalies: anomalies.map((a) => ({
        title: a.title,
        type: a.type,
        summary: a.summary,
        isSubFinding: a.isSubFinding,
        parentAttribution: a.parentAttribution,
        evidenceIds: a.evidenceIds,
      })),
      questionnaireAnswers: input.questionnaireAnswers ?? null,
      EQUIPMENT_VS_BILL_CHECK:
        businessLoadCheck.items.length > 0
          ? {
              status: businessLoadCheck.status,
              explainedPct: businessLoadCheck.explainedPct,
              modeledDailyKwh: businessLoadCheck.modeledDailyKwh,
              actualBilledDailyKwh: businessLoadCheck.actualBilledDailyKwh,
              totalConnectedWatts: businessLoadCheck.totalConnectedWatts,
              summary: businessLoadCheck.checkSummary,
            }
          : null,
      availableActions: availableActions.map((a) => ({
        id: a.id,
        title: a.title,
        investmentInr: a.investmentInr,
        projectedMonthlySavingsInr: a.projectedMonthlySavingsInr,
        evidenceIds: a.evidenceIds,
      })),
    });

    const ctx = { exhibits, summaryJson, language: input.language };
    const [forensicsRes, efficiencyRes] = await Promise.all([
      runForensicsAgent(llmConfig, ctx),
      runEfficiencyAgent(llmConfig, ctx),
    ]);

    const forensics: AgentFinding = forensicsRes?.finding ?? fallbackAgents.forensics;
    const efficiency: AgentFinding = efficiencyRes?.finding ?? fallbackAgents.efficiency;

    const skepticRes = await runSkepticAgent(llmConfig, ctx, { forensics, efficiency });
    const skeptic: AgentFinding = skepticRes?.finding ?? fallbackAgents.skeptic;

    const auditorRes = await runAuditorAgent(llmConfig, ctx, { forensics, efficiency, skeptic });
    const auditor: AgentFinding = auditorRes?.finding ?? fallbackAgents.auditor;

    const liveSuccessCount = [forensicsRes, efficiencyRes, skepticRes, auditorRes].filter(
      Boolean
    ).length;

    const strippedCitationCount =
      (forensicsRes?.strippedCount ?? 0) +
      (efficiencyRes?.strippedCount ?? 0) +
      (skepticRes?.strippedCount ?? 0) +
      (auditorRes?.strippedCount ?? 0);

    const isFullLive = liveSuccessCount > 0;
    const response: InvestigationResult = {
      investigationId: input.investigationId,
      runId,
      executionMode: isFullLive
        ? "live_ai"
        : input.dataSourceMode === "hotel_demo"
          ? "demo_fallback"
          : "calculation_fallback",
      providerLabel: isFullLive
        ? `Live AI Council (${llmConfig.provider.toUpperCase()} · ${llmConfig.model})`
        : "Deterministic Fallback (AI Provider Unavailable)",
      ...(liveSuccessCount < 4
        ? {
            fallbackReason: `${4 - liveSuccessCount} agent call(s) fell back to deterministic evidence-grounded findings.`,
          }
        : {}),
      generatedAt: new Date().toISOString(),
      agents: { forensics, efficiency, skeptic, auditor },
      verdictTable,
      recommendedActions: availableActions,
      strippedCitationCount,
    };

    return NextResponse.json(response);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Investigation API failed" },
      { status: 500 }
    );
  }
}

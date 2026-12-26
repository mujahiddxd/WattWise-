import type { AgentFinding } from "@/types";
import { callLlmJson, type LlmConfig } from "./llm-client";
import { AgentFindingSchema, sanitizeAgentFinding } from "./schemas";
import type { AgentContextInput } from "./forensics";

const SYSTEM_PROMPT = `You are the Chief Auditor on WattWise's 4-Member AI Council.
Consolidate Forensics, Efficiency, and Skeptic findings into an honest, strictly reconciled audit summary.
- Confirm Total Delta = Billing Days + Daily Usage + Tariff Variance (never double-count sub-findings).
- Prioritize zero-cost operational checks before capital replacements.
- Never invent numbers or Exhibit IDs. Cite only AVAILABLE_EXHIBIT_IDS.
Return ONLY valid JSON matching:
{"agentId":"auditor","agentName":"Chief Auditor","roleTitle":"Consolidated Verdict & Action Plan","status":"completed","summary":"...","bullets":[{"text":"...","evidenceIds":["E1"],"claimType":"confirmed_from_data"}],"limitations":["..."]}
Allowed claimType values: confirmed_from_data | possible_explanation | requires_inspection | user_reported.`;

export async function runAuditorAgent(
  config: LlmConfig,
  ctx: AgentContextInput,
  prior: { forensics: AgentFinding; efficiency: AgentFinding; skeptic: AgentFinding }
): Promise<{ finding: AgentFinding; strippedCount: number } | null> {
  const prompt = `${ctx.summaryJson}\n\nCOUNCIL_FINDINGS:\n${JSON.stringify(prior)}`;
  const raw = await callLlmJson(config, SYSTEM_PROMPT, prompt);
  const parsed = AgentFindingSchema.safeParse(raw);
  if (!parsed.success) return null;
  return sanitizeAgentFinding({ ...parsed.data, agentId: "auditor" }, ctx.exhibits);
}

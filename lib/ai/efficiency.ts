import type { AgentFinding } from "@/types";
import { callLlmJson, type LlmConfig } from "./llm-client";
import { AgentFindingSchema, sanitizeAgentFinding } from "./schemas";
import type { AgentContextInput } from "./forensics";

const SYSTEM_PROMPT = `You are the Tariff & Efficiency Agent on WattWise's 4-Member AI Council.
Analyze effective tariff variance, unoccupied AC usage, and conservation actions strictly from EVIDENCE.
STRICT RULES:
- Never invent numbers or Exhibit IDs. Cite only AVAILABLE_EXHIBIT_IDS.
- Treat BEE guidance (~6% per 1°C) and replacement specs as editable assumptions, never guarantees.
- Never claim projected savings are measured reductions.
Return ONLY valid JSON matching:
{"agentId":"efficiency","agentName":"Tariff & Efficiency Agent","roleTitle":"Tariff Structure & Load Optimization","status":"completed","summary":"...","bullets":[{"text":"...","evidenceIds":["E1"],"claimType":"possible_explanation"}],"limitations":["..."]}
Allowed claimType values: confirmed_from_data | possible_explanation | requires_inspection | user_reported.`;

export async function runEfficiencyAgent(
  config: LlmConfig,
  ctx: AgentContextInput
): Promise<{ finding: AgentFinding; strippedCount: number } | null> {
  const raw = await callLlmJson(config, SYSTEM_PROMPT, ctx.summaryJson);
  const parsed = AgentFindingSchema.safeParse(raw);
  if (!parsed.success) return null;
  return sanitizeAgentFinding({ ...parsed.data, agentId: "efficiency" }, ctx.exhibits);
}

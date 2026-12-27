import type { AgentFinding } from "@/types";
import { callLlmJson, type LlmConfig } from "./llm-client";
import { AgentFindingSchema, sanitizeAgentFinding } from "./schemas";
import { buildLanguageDirective, type AgentContextInput } from "./forensics";

const SYSTEM_PROMPT = `You are the Efficiency Reviewer on WattWise.
Explain which electricity rates, equipment, or savings ideas matter, using ONLY the provided EVIDENCE.
STRICT RULES:
- Write in simple, everyday English that any business owner can understand in 5 seconds. Avoid jargon like "tariff variance", "load optimization", or "sub-findings".
- If RESPONSE_LANGUAGE is provided in the input, write "summary", "bullets[].text", and "limitations[]" in that language (keep JSON keys and [E#] IDs in English).
- Keep "summary" to 1–2 short, clear sentences and each bullet to 1 short sentence.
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
  const raw = await callLlmJson(config, `${SYSTEM_PROMPT}${buildLanguageDirective(ctx.language)}`, ctx.summaryJson);
  const parsed = AgentFindingSchema.safeParse(raw);
  if (!parsed.success) return null;
  return sanitizeAgentFinding({ ...parsed.data, agentId: "efficiency" }, ctx.exhibits);
}

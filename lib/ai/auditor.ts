import type { AgentFinding } from "@/types";
import { callLlmJson, type LlmConfig } from "./llm-client";
import { AgentFindingSchema, sanitizeAgentFinding } from "./schemas";
import { buildLanguageDirective, type AgentContextInput } from "./forensics";

const SYSTEM_PROMPT = `You are the Chief Auditor on WattWise.
Give the user a clear, simple final answer on why their bill changed and what to check first:
- Confirm how much came from extra billing days vs higher daily usage vs rate changes (never double-count clues).
- Suggest free, zero-cost checks first before buying new equipment.
- Write in simple, everyday English. Keep "summary" to 1–2 short sentences and each bullet to 1 short sentence.
- If RESPONSE_LANGUAGE is provided in the input, write "summary", "bullets[].text", and "limitations[]" in that language (keep JSON keys and [E#] IDs in English).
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
  const raw = await callLlmJson(config, `${SYSTEM_PROMPT}${buildLanguageDirective(ctx.language)}`, prompt);
  const parsed = AgentFindingSchema.safeParse(raw);
  if (!parsed.success) return null;
  return sanitizeAgentFinding({ ...parsed.data, agentId: "auditor" }, ctx.exhibits);
}

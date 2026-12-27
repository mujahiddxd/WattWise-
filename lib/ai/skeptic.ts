import type { AgentFinding } from "@/types";
import { callLlmJson, type LlmConfig } from "./llm-client";
import { AgentFindingSchema, sanitizeAgentFinding } from "./schemas";
import { buildLanguageDirective, type AgentContextInput } from "./forensics";

const SYSTEM_PROMPT = `You are the Skeptic Reviewer on WattWise.
Point out what else could explain the bill in plain, everyday English:
- Remind the user that a monthly bill alone cannot prove an appliance is broken.
- Make sure extra clues (like overnight usage) are not counted twice on top of the total bill increase.
- Note what came from the user's own answers vs actual meter numbers.
- Keep "summary" to 1–2 short, clear sentences and each bullet to 1 short sentence. Avoid jargon.
- If RESPONSE_LANGUAGE is provided in the input, write "summary", "bullets[].text", and "limitations[]" in that language (keep JSON keys and [E#] IDs in English).
Never invent numbers or Exhibit IDs. Cite only AVAILABLE_EXHIBIT_IDS.
Return ONLY valid JSON matching:
{"agentId":"skeptic","agentName":"Skeptic Agent","roleTitle":"Adversarial Assumption Checker","status":"completed","summary":"...","bullets":[{"text":"...","evidenceIds":["E1"],"claimType":"requires_inspection"}],"limitations":["..."]}
Allowed claimType values: confirmed_from_data | possible_explanation | requires_inspection | user_reported.`;

export async function runSkepticAgent(
  config: LlmConfig,
  ctx: AgentContextInput,
  prior: { forensics: AgentFinding; efficiency: AgentFinding }
): Promise<{ finding: AgentFinding; strippedCount: number } | null> {
  const prompt = `${ctx.summaryJson}\n\nPRIOR_FINDINGS:\n${JSON.stringify(prior)}`;
  const raw = await callLlmJson(config, `${SYSTEM_PROMPT}${buildLanguageDirective(ctx.language)}`, prompt);
  const parsed = AgentFindingSchema.safeParse(raw);
  if (!parsed.success) return null;
  return sanitizeAgentFinding({ ...parsed.data, agentId: "skeptic" }, ctx.exhibits);
}

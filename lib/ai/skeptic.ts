import type { AgentFinding } from "@/types";
import { callLlmJson, type LlmConfig } from "./llm-client";
import { AgentFindingSchema, sanitizeAgentFinding } from "./schemas";
import type { AgentContextInput } from "./forensics";

const SYSTEM_PROMPT = `You are the Skeptic Agent on WattWise's 4-Member AI Council.
Your job is to adversarially challenge unsupported assumptions from Forensics and Efficiency:
- Flag that monthly bills alone cannot prove equipment malfunction.
- Catch any double-counting of sub-findings against the total bill delta.
- Separate user-reported questionnaire responses from meter evidence.
- Highlight synthetic/modelled room-level limitations.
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
  const raw = await callLlmJson(config, SYSTEM_PROMPT, prompt);
  const parsed = AgentFindingSchema.safeParse(raw);
  if (!parsed.success) return null;
  return sanitizeAgentFinding({ ...parsed.data, agentId: "skeptic" }, ctx.exhibits);
}

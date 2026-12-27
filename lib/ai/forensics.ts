import type { AgentFinding, ExhibitMap } from "@/types";
import { callLlmJson, type LlmConfig } from "./llm-client";
import { AgentFindingSchema, sanitizeAgentFinding } from "./schemas";

export interface AgentContextInput {
  exhibits: ExhibitMap;
  summaryJson: string;
  language?: "en" | "hi" | "mr" | "ta";
}

export function buildLanguageDirective(language?: "en" | "hi" | "mr" | "ta"): string {
  if (!language || language === "en") return "";
  const langLabel =
    language === "hi"
      ? "HINDI (Devanagari script — सरल हिंदी)"
      : language === "mr"
        ? "MARATHI (Devanagari script — साधी मराठी)"
        : "TAMIL (Tamil script — எளிய தமிழ்)";
  return `
LANGUAGE REQUIREMENT (${langLabel}):
- Write "summary", "bullets[].text", and "limitations[]" in plain, natural ${langLabel} that an Indian hotel manager or shopkeeper can understand easily.
- Keep ALL JSON keys, "agentId", "status", and "claimType" enum values in English exactly as specified.
- Keep ALL Exhibit IDs (e.g. "E1", "E7"), room numbers (e.g. 204, 207), currency symbols/values (₹, Rs), kWh/W units, and time windows (00:00–05:00) exact and unchanged.`;
}

const COMMON_RULES = `
STRICT RULES:
- Write in simple, everyday English that any business owner can understand in 5 seconds. Avoid jargon like "attribution", "variance", "sub-findings", "normalized", or "reconciled".
- Always address the user's own situationDescription and equipmentItems from questionnaireAnswers directly in your answer (clearly noting it as user-reported context).
- If RESPONSE_LANGUAGE is provided in the input, write "summary", "bullets[].text", and "limitations[]" in that language (keep JSON keys and [E#] IDs in English).
- Keep "summary" to 1–2 short, clear sentences and each bullet to 1 short sentence.
- Never invent numbers, rupee amounts, or kWh values not present in EVIDENCE.
- Every bullet MUST cite 1+ existing Exhibit IDs from AVAILABLE_EXHIBIT_IDS (e.g. "E1", "E7").
- NEVER claim an appliance fault/malfunction is proven by monthly bills alone.
- NEVER add sub-findings (overnight load, unoccupied ACs) on top of the total bill delta.
- Label projected savings as estimates, never measured reductions.
Return ONLY valid JSON matching:
{"agentId":"forensics","agentName":"Forensics Agent","roleTitle":"Billing & Anomaly Forensics","status":"completed","summary":"...","bullets":[{"text":"...","evidenceIds":["E1"],"claimType":"confirmed_from_data"}],"limitations":["..."]}
Allowed claimType values: confirmed_from_data | possible_explanation | requires_inspection | user_reported.
`;

export async function runForensicsAgent(
  config: LlmConfig,
  ctx: AgentContextInput
): Promise<{ finding: AgentFinding; strippedCount: number } | null> {
  const system = `You are the Forensics Agent on WattWise's 4-Member AI Council. Analyze billing days, normalized daily kWh, rupee attribution, and overnight base-load anomalies.${COMMON_RULES}${buildLanguageDirective(ctx.language)}`;
  const raw = await callLlmJson(config, system, ctx.summaryJson);
  const parsed = AgentFindingSchema.safeParse(raw);
  if (!parsed.success) return null;
  return sanitizeAgentFinding({ ...parsed.data, agentId: "forensics" }, ctx.exhibits);
}

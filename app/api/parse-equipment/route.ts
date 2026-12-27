import { NextResponse } from "next/server";
import { z } from "zod";
import { detectLlmConfig, callLlmJson } from "@/lib/ai/llm-client";
import {
  estimateEquipmentDefaults,
  extractEquipmentFromQuestionnaire,
} from "@/lib/calculations/business-load-check";

export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  text: z.string().max(600),
  followUps: z.record(z.string().max(300)).optional(),
});

const RawEquipmentItemSchema = z.object({
  name: z.string().min(1),
  quantity: z.coerce.number().finite().optional().default(1),
  watts: z.coerce.number().finite().optional(),
  dailyHours: z.coerce.number().finite().optional(),
  followUpQuestion: z.string().optional(),
  aiNote: z.string().optional(),
});

const LlmResponseSchema = z.object({
  items: z.array(RawEquipmentItemSchema).max(20),
});

const SYSTEM_PROMPT = `You extract electrical appliances, equipment, and usage scenarios from a user's plain-English description of what changed in their home or business electricity usage this month.

If follow-up answers from the user are also provided for specific appliances (e.g. "i use occasionally for 4 hours", "only on weekends 3 hrs", "1500W 2 hrs daily"), use them to compute an accurate average dailyHours and watts for that appliance:
- "daily 4 hours" -> dailyHours: 4
- "occasionally for 4 hours" (e.g. ~2-3 times/week) -> dailyHours: 1.5 (average per day)
- "weekends 4 hours" (2 days/week) -> dailyHours: 1.1
- "rarely 1 hour" -> dailyHours: 0.3
- If wattage/mode is mentioned (e.g. "heavy gaming", "eco mode", "1200W"), adjust watts accordingly.

Return strictly valid JSON with this shape:
{
  "items": [
    {
      "name": "Clean canonical appliance name (e.g. 'PlayStation 5 (PS5)', 'Coffee Machine', 'Air Fryer')",
      "quantity": 1,
      "watts": 200,
      "dailyHours": 1.5,
      "followUpQuestion": "Short natural-language question about how often & how long they use it (e.g. 'How often and for how many hours do you use the PS5?')",
      "aiNote": "Short confirmation when a follow-up answer was parsed (e.g. 'Occasional 4h sessions ≈ 1.5h/day avg')"
    }
  ]
}

Rules:
- Handle ANY appliance or scenario:
  - Explicit counts ("5 ps5", "two coffee machine") -> exact quantity.
  - Singular / unnumbered mentions ("bought an air fryer", "i have one ps5") -> quantity: 1.
  - Scenarios ("ACs stayed on 14 hours in 6 rooms") -> extract equipment, quantity, and dailyHours.
- Strip filler words ("add", "as well", "also", "too", "more", "extra", "i have").
- Use realistic real-world average operating watts.
- If no electrical equipment or power-using scenario is mentioned, return {"items": []}.`;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const text = parsed.data.text.trim();
    const followUps = parsed.data.followUps ?? {};
    if (!text) {
      return NextResponse.json({ items: [], source: "empty" });
    }

    const followUpLines = Object.entries(followUps)
      .filter(([, ans]) => ans.trim().length > 0)
      .map(([eqName, ans]) => `- ${eqName}: "${ans.trim()}"`)
      .join("\n");

    const userPrompt = followUpLines
      ? `User description:\n"""\n${text}\n"""\n\nUser's follow-up answers about usage:\n${followUpLines}`
      : `User description:\n"""\n${text}\n"""`;

    const llmConfig = detectLlmConfig();
    if (llmConfig) {
      const raw = await callLlmJson(llmConfig, SYSTEM_PROMPT, userPrompt, 15000);
      const validated = LlmResponseSchema.safeParse(raw);
      if (validated.success) {
        const normalized = validated.data.items.slice(0, 12).map((item, idx) => {
          const cleanName = item.name.trim().slice(0, 80);
          const def = estimateEquipmentDefaults(cleanName);
          const qty = Math.max(1, Math.min(1000, Math.round(item.quantity || 1)));
          const watts = Math.max(
            1,
            Math.min(50000, Math.round(item.watts && item.watts > 0 ? item.watts : def.watts))
          );
          const dailyHours = Math.max(
            0.1,
            Math.min(
              24,
              Math.round((item.dailyHours && item.dailyHours > 0 ? item.dailyHours : def.dailyHours) * 10) / 10
            )
          );

          return {
            id: `ai-eq-${idx + 1}`,
            name: cleanName,
            quantity: qty,
            watts,
            dailyHours,
            followUpQuestion: item.followUpQuestion?.trim().slice(0, 140),
            aiNote: item.aiNote?.trim().slice(0, 140),
          };
        });

        return NextResponse.json({
          source: "ai",
          items: normalized,
        });
      }
    }

    // Fallback to deterministic local extractor if no LLM key or LLM call fails
    const fallbackItems = extractEquipmentFromQuestionnaire({
      propertyType: "other",
      periodChanges: ["not_sure"],
      primaryHeavyAppliance: "none",
      acSetpointRange: "no_ac",
      maintenanceStatus: "unknown",
      situationDescription: text,
    }).map((item) => {
      const def = estimateEquipmentDefaults(item.name);
      return {
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        watts: item.watts ?? def.watts,
        dailyHours: item.dailyHours ?? def.dailyHours,
      };
    });

    return NextResponse.json({ source: "fallback", items: fallbackItems });
  } catch {
    return NextResponse.json({ error: "Failed to parse equipment" }, { status: 500 });
  }
}

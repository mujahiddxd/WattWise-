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

const EXTRACT_PROMPT = `You extract electrical appliances, equipment, and usage scenarios from a user's plain-English description of what changed in their home or business electricity usage this month.

If follow-up answers from the user are also provided for specific appliances (e.g. "i use occasionally for 4 hours", "only on weekends 3 hrs", "1500W 2 hrs daily"), use them to compute an accurate average dailyHours and watts for that appliance:
- "daily 4 hours" -> dailyHours: 4
- "occasionally for 4 hours" (~2-3 times/week) -> dailyHours: 1.5 (average per day)
- "weekends 4 hours" (2 days/week) -> dailyHours: 1.1
- "rarely 1 hour" -> dailyHours: 0.3

Return strictly valid JSON with this shape:
{
  "items": [
    {
      "name": "Clean canonical appliance name",
      "quantity": 1,
      "watts": 1500,
      "dailyHours": 6,
      "followUpQuestion": "Short natural-language question about how often & how long they use it",
      "aiNote": "Short confirmation if a follow-up answer was parsed (otherwise empty string)"
    }
  ]
}

Rules:
- Handle ANY appliance, count (digits or words), singular mention (quantity: 1), or scenario.
- Strip filler words ("add", "as well", "also", "too", "more", "extra", "i have").
- Use realistic real-world average operating watts for the appliance type.
- If no electrical equipment or power-using scenario is mentioned, return {"items": []}.`;

const VALIDATE_PROMPT = `You are a strict electrical-engineering fact-checker.
You will receive a user's original description and a JSON list of extracted appliances with their estimated watts, quantity, and dailyHours.

Your job:
1. Check EVERY item for real-world physical & engineering realism (for ANY appliance, common or obscure).
2. If an item's watts, dailyHours, or quantity is physically impossible or implausible—whether from an LLM mistake OR because the user entered an impossible claim (e.g. "150 watt AC", "50 watt geyser", "5000 watt LED bulb", "30 hours/day")—correct it to a realistic real-world operating value (accounting for modifiers like "old", "heavy", "mini", "commercial").
3. Whenever you correct a value, set "aiNote" to a concise, friendly 1-line explanation (e.g. "AI check: real ACs don't run at 150W — adjusted to ~1,500W (typical split AC).").
4. If an item is already realistic, preserve its values and existing aiNote unchanged.
5. Do NOT add or remove items; keep the same item list length and order.

Return strictly valid JSON with the exact same shape: { "items": [...] }.`;

function normalizeItems(items: z.infer<typeof RawEquipmentItemSchema>[]) {
  return items.slice(0, 12).map((item, idx) => {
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
    const note = item.aiNote?.trim();

    return {
      id: `ai-eq-${idx + 1}`,
      name: cleanName,
      quantity: qty,
      watts,
      dailyHours,
      followUpQuestion: item.followUpQuestion?.trim().slice(0, 140),
      ...(note ? { aiNote: note.slice(0, 180) } : {}),
    };
  });
}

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
      // Pass 1: Extract appliances & usage from user's free text
      const rawExtract = await callLlmJson(llmConfig, EXTRACT_PROMPT, userPrompt, 15000);
      const extracted = LlmResponseSchema.safeParse(rawExtract);
      if (extracted.success) {
        if (extracted.data.items.length === 0) {
          return NextResponse.json({ source: "ai", items: [] });
        }

        // Pass 2: AI electrical-engineering validator checks every item for physical realism
        const validatePrompt = `${userPrompt}\n\nExtracted items to validate:\n${JSON.stringify(
          { items: extracted.data.items },
          null,
          2
        )}`;
        const rawValidated = await callLlmJson(llmConfig, VALIDATE_PROMPT, validatePrompt, 12000);
        const rechecked = LlmResponseSchema.safeParse(rawValidated);

        const finalItems =
          rechecked.success && rechecked.data.items.length > 0
            ? rechecked.data.items
            : extracted.data.items;

        return NextResponse.json({
          source: "ai",
          validated: rechecked.success && rechecked.data.items.length > 0,
          items: normalizeItems(finalItems),
        });
      }
    }

    // Fallback to local extractor only if no LLM key or LLM call fails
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

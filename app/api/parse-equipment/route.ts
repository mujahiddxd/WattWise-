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
});

const ParsedPresetSchema = z.object({
  label: z.string().min(1).max(40),
  watts: z.number().min(1).max(50000),
});

const ParsedEquipmentItemSchema = z.object({
  name: z.string().min(1).max(80),
  quantity: z.number().min(1).max(1000),
  watts: z.number().min(1).max(50000),
  dailyHours: z.number().min(0.1).max(24),
  followUpQuestion: z.string().min(1).max(140).optional(),
  presets: z.array(ParsedPresetSchema).min(2).max(4).optional(),
});

const LlmResponseSchema = z.object({
  items: z.array(ParsedEquipmentItemSchema).max(12),
});

const SYSTEM_PROMPT = `You extract electrical appliances and equipment from a user's plain-English description of what changed in their home or business electricity usage this month.

Return strictly valid JSON with this shape:
{
  "items": [
    {
      "name": "Clean canonical appliance name (e.g. 'PlayStation 5 (PS5)', 'Air Fryer', '1.5-Ton Split AC')",
      "quantity": 5,
      "watts": 200,
      "dailyHours": 4,
      "followUpQuestion": "Short device-specific wattage/usage question (e.g. 'What mode / power draw per PS5?')",
      "presets": [
        { "label": "100W Idle/Menu", "watts": 100 },
        { "label": "200W Active Gaming", "watts": 200 },
        { "label": "220W 4K Heavy", "watts": 220 }
      ]
    }
  ]
}

Rules:
- Strip filler words like "add", "as well", "also", "too", "more", "extra", "we got" from the equipment name.
- Use realistic real-world average operating wattage (e.g. PS5 ~200W, Air Fryer ~1500W, Gaming PC ~400W, 1.5-Ton AC ~1500W, Ceiling Fan ~75W).
- If the user didn't specify hours/day, pick a realistic typical dailyHours for that device.
- Provide 3 realistic wattage presets tailored to that specific appliance.
- If no electrical equipment is mentioned, return {"items": []}.`;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const text = parsed.data.text.trim();
    if (!text) {
      return NextResponse.json({ items: [], source: "empty" });
    }

    const llmConfig = detectLlmConfig();
    if (llmConfig) {
      const raw = await callLlmJson(
        llmConfig,
        SYSTEM_PROMPT,
        `User description:\n"""\n${text}\n"""`,
        12000
      );
      const validated = LlmResponseSchema.safeParse(raw);
      if (validated.success) {
        return NextResponse.json({
          source: "ai",
          items: validated.data.items.map((item, idx) => ({
            id: `ai-eq-${idx + 1}`,
            name: item.name.trim(),
            quantity: Math.max(1, Math.round(item.quantity)),
            watts: Math.round(item.watts),
            dailyHours: Math.round(item.dailyHours * 10) / 10,
            followUpQuestion: item.followUpQuestion,
            presets: item.presets,
          })),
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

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

const RawPresetSchema = z.object({
  label: z.string().min(1),
  watts: z.coerce.number().finite().positive(),
});

const RawEquipmentItemSchema = z.object({
  name: z.string().min(1),
  quantity: z.coerce.number().finite().optional().default(1),
  watts: z.coerce.number().finite().optional(),
  dailyHours: z.coerce.number().finite().optional(),
  followUpQuestion: z.string().optional(),
  presets: z.array(RawPresetSchema).optional(),
});

const LlmResponseSchema = z.object({
  items: z.array(RawEquipmentItemSchema).max(20),
});

const SYSTEM_PROMPT = `You extract electrical appliances, equipment, and usage scenarios from a user's plain-English description of what changed in their home or business electricity usage this month.

Return strictly valid JSON with this shape:
{
  "items": [
    {
      "name": "Clean canonical appliance name (e.g. 'Coffee Machine', 'PlayStation 5 (PS5)', 'Air Fryer', '1.5-Ton Split AC')",
      "quantity": 2,
      "watts": 1200,
      "dailyHours": 2,
      "followUpQuestion": "Short device-specific wattage/usage question (e.g. 'What type of coffee machine (drip, espresso, commercial)?')",
      "presets": [
        { "label": "800W Drip", "watts": 800 },
        { "label": "1200W Espresso", "watts": 1200 },
        { "label": "2200W Commercial", "watts": 2200 }
      ]
    }
  ]
}

Rules:
- Handle ANY appliance or scenario:
  - Explicit counts ("5 ps5", "two coffee machine", "a dozen fans") -> exact quantity.
  - Singular / unnumbered mentions ("bought an air fryer", "new geyser", "installed an EV charger") -> quantity: 1.
  - Scenarios ("ACs stayed on 14 hours in 6 rooms", "guests left heaters on all night") -> extract the equipment, inferred quantity, and inferred dailyHours (e.g. 14).
- Strip filler words ("add", "as well", "also", "too", "more", "extra", "we got", "bought", "installed").
- Use realistic real-world average operating watts (e.g. PS5 ~200W, Air Fryer ~1500W, Coffee Machine ~1200W, Gaming PC ~400W, 1.5-Ton AC ~1500W, Geyser ~2000W, Ceiling Fan ~75W).
- Provide 3 realistic wattage presets tailored to that specific appliance.
- If no electrical equipment or power-using scenario is mentioned, return {"items": []}.`;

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
        15000
      );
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
          const presets =
            item.presets && item.presets.length > 0
              ? item.presets.slice(0, 4).map((p) => ({
                  label: p.label.trim().slice(0, 40),
                  watts: Math.max(1, Math.min(50000, Math.round(p.watts))),
                }))
              : undefined;

          return {
            id: `ai-eq-${idx + 1}`,
            name: cleanName,
            quantity: qty,
            watts,
            dailyHours,
            followUpQuestion: item.followUpQuestion?.trim().slice(0, 140),
            presets,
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

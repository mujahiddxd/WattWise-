import { z } from "zod";
import type { AgentFinding, ExhibitMap } from "@/types";
import { validateExhibitIds } from "@/lib/calculations/exhibits";

export const AgentBulletSchema = z.object({
  text: z.string().min(1),
  evidenceIds: z.array(z.string()).min(1),
  claimType: z.enum([
    "confirmed_from_data",
    "possible_explanation",
    "requires_inspection",
    "user_reported",
  ]),
});

export const AgentFindingSchema = z.object({
  agentId: z.enum(["forensics", "efficiency", "skeptic", "auditor"]),
  agentName: z.string().min(1),
  roleTitle: z.string().min(1),
  status: z.enum(["completed", "failed"]),
  summary: z.string().min(1),
  bullets: z.array(AgentBulletSchema).min(1),
  limitations: z.array(z.string()).default([]),
});

export const InvestigateRequestSchema = z.object({
  investigationId: z.string().min(1),
  dataSourceMode: z.enum(["hotel_demo", "uploaded_csv"]),
  normalizedBills: z.array(z.any()).min(1),
  attribution: z.any().nullable(),
  anomalies: z.array(z.any()),
  exhibits: z.record(z.any()),
  questionnaireAnswers: z
    .object({
      didAnythingChange: z.enum([
        "increased_occupancy",
        "longer_operating_hours",
        "increased_appliance_usage",
        "new_appliances",
        "nothing_changed",
        "not_sure",
        "skipped",
      ]),
      selectedApplianceType: z
        .enum(["ac", "fan", "led", "tv", "water_heater", "refrigerator"])
        .optional(),
      previousDailyHours: z.number().min(0).max(24).optional(),
      currentDailyHours: z.number().min(0).max(24).optional(),
      submittedAt: z.string().optional(),
    })
    .nullable()
    .optional(),
  availableActions: z.array(z.any()).default([]),
});

/**
 * Server-side citation guardrail: validates every bullet's `evidenceIds`
 * against the provided ExhibitMap and strips any hallucinated/invented IDs.
 */
export function sanitizeAgentFinding(
  finding: AgentFinding,
  exhibits: ExhibitMap
): { finding: AgentFinding; strippedCount: number } {
  let strippedCount = 0;
  const allStripped: string[] = [];

  const bullets = finding.bullets.map((b) => {
    const check = validateExhibitIds(b.evidenceIds, exhibits);
    if (check.invalidIds.length > 0) {
      strippedCount += check.invalidIds.length;
      allStripped.push(...check.invalidIds);
    }
    return {
      ...b,
      evidenceIds: check.validIds,
    };
  });

  return {
    finding: {
      ...finding,
      bullets,
      ...(allStripped.length > 0 ? { strippedIds: Array.from(new Set(allStripped)) } : {}),
    },
    strippedCount,
  };
}

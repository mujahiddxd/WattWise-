import { describe, expect, it } from "vitest";
import { runHotelInvestigationEngine, validateExhibitIds } from "@/lib/calculations";
import { buildHotelConservationActions } from "@/lib/recommendations/hotel-actions";
import {
  buildFallbackAgentFindings,
  buildFallbackVerdictTable,
} from "@/lib/ai/fallback";
import {
  InvestigateRequestSchema,
  QuestionnaireAnswersSchema,
  sanitizeAgentFinding,
} from "@/lib/ai/schemas";
import { buildSkippedQuestionnaireAnswers } from "@/lib/ai/questionnaire-schema";
import {
  EQUIPMENT_PRESETS,
  isAcEquipmentName,
  shouldShowAcSetpoint,
} from "@/components/questionnaire/ContextualQuestionnaire";
import { useInvestigationStore } from "@/store/investigationStore";

describe("Phase 4–6 AI Council, citation guardrails & conservation actions", () => {
  const result = runHotelInvestigationEngine();
  const actions = buildHotelConservationActions({
    appliances: result.dataset.appliances,
    operatingSchedules: result.dataset.operatingSchedules,
    occupancy: result.dataset.occupancy,
    replacementOptions: result.dataset.replacementOptions,
    normalizedBills: result.normalizedBills,
    anomalies: result.anomalies,
    ratePerKwh: 10,
    daysPerMonth: 30,
  });

  it("derives dataset-backed conservation actions dynamically without hardcoded savings", () => {
    expect(actions).toHaveLength(5);
    expect(actions.some((a) => a.id === "act-occupied-ac-24c")).toBe(true);
    expect(actions.some((a) => a.id === "act-geyser-timers")).toBe(true);
    for (const act of actions) {
      expect(act.triggerReason).toBeTruthy();
      expect(act.effortLevel).toBeTruthy();
    }

    const acAction = actions.find((a) => a.id === "act-shutdown-unoccupied-acs");
    expect(acAction).toBeDefined();
    expect(acAction?.affectedRooms).toEqual(["204", "207", "302", "305"]);
    expect(acAction?.estimatedDailyKwhReduction).toBe(12.6);
    expect(acAction?.estimatedMonthlyKwhReduction).toBe(378);
    expect(acAction?.projectedMonthlySavingsInr).toBe(3780);
    expect(acAction?.investmentInr).toBe(0);
    expect(acAction?.paybackMonths).toBe(0);

    const scheduleAction = actions.find((a) => a.id === "act-optimize-overnight-schedules");
    expect(scheduleAction).toBeDefined();
    expect(scheduleAction?.investmentInr).toBe(0);
    expect(scheduleAction?.projectedMonthlySavingsInr).toBeGreaterThan(0);

    const bldcAction = actions.find((a) => a.id === "act-replace-10-fans-bldc");
    expect(bldcAction).toBeDefined();
    expect(bldcAction?.investmentInr).toBe(32000);
    expect(bldcAction?.paybackMonths).not.toBeNull();
  });

  it("ensures every fallback agent finding and verdict row cites only valid [E#] exhibits", () => {
    const ctx = {
      dataSourceMode: "hotel_demo" as const,
      normalizedBills: result.normalizedBills,
      attribution: result.attribution,
      anomalies: result.anomalies,
      exhibits: result.exhibits,
      questionnaireAnswers: {
        propertyType: "hotel" as const,
        periodChanges: ["not_sure" as const],
        primaryHeavyAppliance: "ac" as const,
        previousDailyHours: 4,
        currentDailyHours: 8,
        acSetpointRange: "21_22" as const,
        maintenanceStatus: "unknown" as const,
      },
      availableActions: actions,
    };

    const agents = buildFallbackAgentFindings(ctx);
    const verdict = buildFallbackVerdictTable(ctx);

    for (const agent of Object.values(agents)) {
      expect(agent.status).toBe("completed");
      for (const b of agent.bullets) {
        expect(b.evidenceIds.length).toBeGreaterThan(0);
        const check = validateExhibitIds(b.evidenceIds, result.exhibits);
        expect(check.isValid, `Invalid exhibit IDs in ${agent.agentId}: ${check.invalidIds}`).toBe(true);
      }
    }

    for (const row of verdict) {
      const check = validateExhibitIds(row.evidenceIds, result.exhibits);
      expect(check.isValid).toBe(true);
    }

    // Must never claim equipment malfunction is proven
    const faultRow = verdict.find((v) => v.finding.toLowerCase().includes("malfunction"));
    expect(faultRow?.statusTone).toBe("insufficient");
  });

  it("strips hallucinated exhibit IDs in server-side sanitizer", () => {
    const { finding, strippedCount } = sanitizeAgentFinding(
      {
        agentId: "forensics",
        agentName: "Forensics Agent",
        roleTitle: "Billing Forensics",
        status: "completed",
        summary: "Summary",
        bullets: [
          {
            text: "Test finding",
            evidenceIds: ["E1", "E999", "INVENTED_EX"],
            claimType: "confirmed_from_data",
          },
        ],
        limitations: [],
      },
      result.exhibits
    );
    expect(strippedCount).toBe(2);
    expect(finding.bullets[0].evidenceIds).toEqual(["E1"]);
    expect(finding.strippedIds).toEqual(["E999", "INVENTED_EX"]);
  });

  it("produces honest calculation-only fallback for uploaded whole-building CSVs", () => {
    const verdict = buildFallbackVerdictTable({
      dataSourceMode: "uploaded_csv",
      normalizedBills: result.normalizedBills,
      attribution: result.attribution,
      anomalies: [],
      exhibits: result.exhibits,
      availableActions: [],
    });
    expect(verdict.some((v) => v.finding.toLowerCase().includes("unoccupied"))).toBe(false);
    expect(verdict.some((v) => v.finding.toLowerCase().includes("malfunction"))).toBe(true);
  });

  it("validates structured 6-question QuestionnaireAnswers strictly with Zod and rejects free text", () => {
    const valid = QuestionnaireAnswersSchema.safeParse({
      propertyType: "hostel",
      periodChanges: ["increased_occupancy", "seasonal_heat_ac"],
      primaryHeavyAppliance: "ac",
      previousDailyHours: 5,
      currentDailyHours: 9.5,
      acSetpointRange: "18_20",
      maintenanceStatus: "not_serviced_6m_plus",
    });
    expect(valid.success).toBe(true);

    const skipped = QuestionnaireAnswersSchema.safeParse(
      buildSkippedQuestionnaireAnswers("office")
    );
    expect(skipped.success).toBe(true);

    // Rejects arbitrary free-text property type or unknown keys
    const freeText = QuestionnaireAnswersSchema.safeParse({
      propertyType: "My custom guest house",
      periodChanges: ["lots of guests"],
      primaryHeavyAppliance: "ac",
      acSetpointRange: "23_24",
      maintenanceStatus: "unknown",
      freeTextNotes: "random text",
    });
    expect(freeText.success).toBe(false);

    // Rejects combining "nothing_changed" with another change option
    const conflicting = QuestionnaireAnswersSchema.safeParse({
      propertyType: "hotel",
      periodChanges: ["nothing_changed", "increased_occupancy"],
      primaryHeavyAppliance: "ac",
      acSetpointRange: "23_24",
      maintenanceStatus: "serviced_recently",
    });
    expect(conflicting.success).toBe(false);

    // Rejects invalid hours out of 0..24 bounds
    const badHours = QuestionnaireAnswersSchema.safeParse({
      propertyType: "hotel",
      periodChanges: ["longer_operating_hours"],
      primaryHeavyAppliance: "ac",
      previousDailyHours: -1,
      currentDailyHours: 30,
      acSetpointRange: "21_22",
      maintenanceStatus: "unknown",
    });
    expect(badHours.success).toBe(false);

    // Verify InvestigateRequestSchema accepts validated questionnaireAnswers
    const reqCheck = InvestigateRequestSchema.safeParse({
      investigationId: result.investigationId,
      dataSourceMode: "hotel_demo",
      normalizedBills: result.normalizedBills,
      attribution: result.attribution,
      anomalies: result.anomalies,
      exhibits: result.exhibits,
      questionnaireAnswers: valid.success ? valid.data : null,
      availableActions: actions,
    });
    expect(reqCheck.success).toBe(true);

    // Verify store rejects invalid input via Zod
    const store = useInvestigationStore.getState();
    expect(() =>
      store.saveQuestionnaireAnswers({
        propertyType: "invalid" as never,
        periodChanges: ["not_sure"],
        primaryHeavyAppliance: "none",
        acSetpointRange: "no_ac",
        maintenanceStatus: "unknown",
      })
    ).toThrow();
  });

  it("shows AC setpoint option only when AC is present and avoids matching words like Machine/Space", () => {
    expect(EQUIPMENT_PRESETS.length).toBeGreaterThan(8);
    expect(EQUIPMENT_PRESETS).toContain("Espresso / Coffee Machines");
    expect(EQUIPMENT_PRESETS).toContain("EV Chargers");

    expect(isAcEquipmentName("Air Conditioners (AC)")).toBe(true);
    expect(isAcEquipmentName("Split AC")).toBe(true);
    expect(isAcEquipmentName("Espresso / Coffee Machines")).toBe(false);
    expect(isAcEquipmentName("Room Heaters / Space Heaters")).toBe(false);
    expect(isAcEquipmentName("Washing Machines / Dryers")).toBe(false);

    // Shown when AC row is present or AC count > 0
    expect(
      shouldShowAcSetpoint({
        acCountInput: "",
        equipmentItems: [{ name: "Air Conditioners (AC)" }],
      })
    ).toBe(true);
    expect(
      shouldShowAcSetpoint({
        acCountInput: "4",
        equipmentItems: [],
      })
    ).toBe(true);

    // Hidden when no AC in equipment list or acCountInput is 0
    expect(
      shouldShowAcSetpoint({
        acCountInput: "",
        equipmentItems: [
          { name: "Espresso / Coffee Machines" },
          { name: "LED / Common Lighting" },
        ],
      })
    ).toBe(false);
    expect(
      shouldShowAcSetpoint({
        acCountInput: "0",
        equipmentItems: [{ name: "Air Conditioners (AC)" }],
      })
    ).toBe(false);
    expect(
      shouldShowAcSetpoint({
        acCountInput: "",
        equipmentItems: [],
      })
    ).toBe(false);
  });
});

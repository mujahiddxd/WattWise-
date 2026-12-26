import { describe, expect, it } from "vitest";
import { runHotelInvestigationEngine, validateExhibitIds } from "@/lib/calculations";
import { buildHotelConservationActions } from "@/lib/recommendations/hotel-actions";
import {
  buildFallbackAgentFindings,
  buildFallbackVerdictTable,
} from "@/lib/ai/fallback";
import { sanitizeAgentFinding } from "@/lib/ai/schemas";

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
    expect(actions).toHaveLength(3);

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
      questionnaireAnswers: { didAnythingChange: "not_sure" as const },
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
});

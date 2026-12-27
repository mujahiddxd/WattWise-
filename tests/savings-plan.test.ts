import { describe, expect, it } from "vitest";
import { parseAndValidateBillsCsv } from "@/lib/csv/bills-csv";
import { runClientInvestigationEngine } from "@/lib/calculations/client-engine";
import { runHotelInvestigationEngine } from "@/lib/calculations";
import { buildHotelConservationActions } from "@/lib/recommendations/hotel-actions";
import {
  buildBuildingPlanActions,
  buildDraftSavingsPlanMarkdown,
  summarizeDraftSavingsPlan,
} from "@/lib/simulation/savings-plan";
import { useSimulationStore } from "@/store/simulationStore";

describe("Draft Savings Plan builder & room override cleanup", () => {
  it("generates building-level savings plan actions from uploaded demand/questionnaire data", () => {
    const csv = [
      "bill_label,start_date,end_date,billing_days,total_kwh,total_bill_inr,sanctioned_load_kw,max_demand_kw",
      "July 2026,2026-07-01,2026-07-30,30,1800,18000,15,14",
      "August 2026,2026-07-31,2026-09-04,36,2520,25200,15,19",
    ].join("\n");
    const parsed = parseAndValidateBillsCsv(csv, "restaurant.csv");
    expect(parsed.valid).toBe(true);

    const engine = runClientInvestigationEngine({
      investigationId: "inv-plan-test",
      bills: parsed.records,
    });

    const actions = buildBuildingPlanActions({
      dataSourceMode: "uploaded_csv",
      normalizedBills: engine.normalizedBills,
      attribution: engine.attribution,
      questionnaireAnswers: {
        propertyType: "restaurant",
        roomCount: 2,
        acCount: 4,
        periodChanges: ["seasonal_heat_ac"],
        primaryHeavyAppliance: "ac",
        previousDailyHours: 6,
        currentDailyHours: 10,
        acSetpointRange: "18_20",
        maintenanceStatus: "not_serviced_6m_plus",
      },
      ratePerKwh: 10,
    });

    expect(actions.some((a) => a.id === "plan-cap-peak-demand")).toBe(true);
    expect(actions.some((a) => a.id === "plan-raise-ac-setpoint-24c")).toBe(true);
    expect(actions.some((a) => a.id === "plan-service-ac-filters")).toBe(true);
    expect(actions.some((a) => a.id === "plan-closing-checklist-baseload")).toBe(true);
    expect(actions.some((a) => a.id === "plan-spike-isolation-audit")).toBe(true);
    const closing = actions.find((a) => a.id === "plan-closing-checklist-baseload");
    expect(closing?.title).toContain("Closing Shutoff Checklist");
    expect(closing?.triggerReason).toBeTruthy();

    // Residential bill should receive home-tailored wording, not café/hotel wording
    const resCsv = [
      "bill_label,start_date,end_date,billing_days,total_kwh,total_bill_inr,tariff_category",
      "May 2026,2026-04-16,2026-05-16,31,86,590,LT I Res 3-Phase",
    ].join("\n");
    const resParsed = parseAndValidateBillsCsv(resCsv, "home.csv");
    const resEngine = runClientInvestigationEngine({
      investigationId: "inv-home-test",
      bills: resParsed.records,
    });
    const resActions = buildBuildingPlanActions({
      dataSourceMode: "uploaded_csv",
      normalizedBills: resEngine.normalizedBills,
      attribution: null,
      questionnaireAnswers: null,
      ratePerKwh: 6.86,
    });
    expect(resActions[0].title).toContain("Night-Off Standby Strip");
    expect(resActions[0].effortLevel).toBe("five_min");

    const summary = summarizeDraftSavingsPlan({
      allActions: actions,
      appliedActionIds: ["plan-cap-peak-demand", "plan-raise-ac-setpoint-24c"],
      baselineMonthlyCostInr: 21000,
      targetSavingsInr: 4000,
    });

    expect(summary.phases[0].actions.length).toBeGreaterThanOrEqual(2);
    expect(summary.totalInvestmentInr).toBe(0);
    expect(summary.combinedPaybackMonths).toBe(0);
    expect(summary.projectedPostPlanBillInr).toBeLessThan(21000);

    const md = buildDraftSavingsPlanMarkdown({
      buildingName: "Spice Garden Restaurant",
      targetBillLabel: "August 2026",
      ratePerKwh: 10,
      summary,
    });
    expect(md).toContain("Spice Garden Restaurant");
    expect(md).toContain("Phase 1 · Immediate ₹0 Operational Wins");
    expect(md).toContain("- [x]");
  });

  it("organizes Hotel Demo actions cleanly and deletes roomOverrides on resetRoomOverrides", () => {
    const hotel = runHotelInvestigationEngine();
    const actions = buildHotelConservationActions({
      appliances: hotel.dataset.appliances,
      operatingSchedules: hotel.dataset.operatingSchedules,
      occupancy: hotel.dataset.occupancy,
      replacementOptions: hotel.dataset.replacementOptions,
      normalizedBills: hotel.normalizedBills,
      anomalies: hotel.anomalies,
      ratePerKwh: 10,
      daysPerMonth: 30,
    });

    const summary = summarizeDraftSavingsPlan({
      allActions: actions,
      appliedActionIds: ["act-shutdown-unoccupied-acs", "act-optimize-overnight-schedules"],
      baselineMonthlyCostInr: 35000,
      targetSavingsInr: 4500,
    });

    expect(summary.projectedMonthlySavingsInr).toBe(4700);
    expect(summary.goalMet).toBe(true);
    expect(summary.projectedPostPlanBillInr).toBe(30300);

    const simStore = useSimulationStore.getState();
    simStore.setRoomAcHours("204", 1);
    expect(useSimulationStore.getState().roomOverrides["204"]).toBeDefined();
    simStore.resetRoomOverrides("204");
    expect(useSimulationStore.getState().roomOverrides["204"]).toBeUndefined();

    const custom = simStore.addCustomPlanAction({
      title: "Install Lobby Timer",
      explanation: "Off after midnight",
      investmentInr: 1200,
      projectedMonthlySavingsInr: 600,
      ratePerKwh: 10,
    });
    expect(useSimulationStore.getState().customPlanActions).toHaveLength(1);
    expect(custom.paybackMonths).toBe(2);
    simStore.removeCustomPlanAction(custom.id);
    expect(useSimulationStore.getState().customPlanActions).toHaveLength(0);
  });
});

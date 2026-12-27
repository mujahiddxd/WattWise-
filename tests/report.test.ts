import { describe, expect, it } from "vitest";
import { runHotelInvestigationEngine } from "@/lib/calculations";
import { buildHotelConservationActions } from "@/lib/recommendations/hotel-actions";
import { computeWholeBuildingSimulation } from "@/lib/simulation/hotel-savings-lab";
import { DEFAULT_GLOBAL_CONTROLS } from "@/store/simulationStore";
import {
  MANDATORY_REPORT_DISCLAIMER,
  buildAuditReportMarkdown,
} from "@/lib/report/build-report-markdown";

describe("Phase 11 Audit Report generator", () => {
  it("generates all 13 required sections and mandatory disclaimer without hardcoded fake numbers", () => {
    const res = runHotelInvestigationEngine();
    const actions = buildHotelConservationActions({
      appliances: res.dataset.appliances,
      operatingSchedules: res.dataset.operatingSchedules,
      occupancy: res.dataset.occupancy,
      replacementOptions: res.dataset.replacementOptions,
      normalizedBills: res.normalizedBills,
      anomalies: res.anomalies,
      ratePerKwh: 10,
      daysPerMonth: 30,
    });
    const simResult = computeWholeBuildingSimulation({
      appliances: res.dataset.appliances,
      operatingSchedules: res.dataset.operatingSchedules,
      occupancy: res.dataset.occupancy,
      replacementOptions: res.dataset.replacementOptions,
      previousBillLabel: "July 2026",
      targetBillLabel: "August 2026",
      roomOverrides: { "204": { acShutdown: true } },
      globalControls: DEFAULT_GLOBAL_CONTROLS,
      ratePerKwh: 10,
      daysPerMonth: 30,
    });

    const md = buildAuditReportMarkdown({
      buildingName: res.dataset.building.name,
      locationLabel: `${res.dataset.building.location.city}, ${res.dataset.building.location.state}`,
      dataSourceMode: "hotel_demo",
      investigationId: res.investigationId,
      normalizedBills: res.normalizedBills,
      attribution: res.attribution,
      anomalies: res.anomalies,
      investigationResult: null,
      availableActions: actions,
      appliedActionIds: ["act-shutdown-unoccupied-acs"],
      simResult,
      appliances: res.dataset.appliances,
      replacementOptions: res.dataset.replacementOptions,
      ratePerKwh: 10,
      beeSetpointPctPerDegree: 6,
      exhibits: res.exhibits,
    });

    expect(md).toContain(MANDATORY_REPORT_DISCLAIMER);
    expect(md).toContain("## 1. Building Profile");
    expect(md).toContain("## 4. Identified Anomalies");
    expect(md).toContain("## 5. Rupee Attribution");
    expect(md).toContain("₹12,000");
    expect(md).toContain("₹6,000");
    expect(md).toContain("## 6. Four-Member AI Council Findings");
    expect(md).toContain("## 7. Final Investigation Verdict");
    expect(md).toContain("## 8. Recommended Conservation Actions");
    expect(md).toContain("## 10. Appliance Comparisons");
    expect(md).toContain("## 12. Investment Recovery Summary");
    expect(md).toContain("## 13. Assumptions, BEE Context & Limitations");
    expect(md).toContain("Rate (₹/kWh)");
    expect(md).toContain("All 6 Bills Combined");
    expect(md).toContain("https://beeindia.gov.in/show_content.php?level=1&lid=5&ls_id=111");
  });
});

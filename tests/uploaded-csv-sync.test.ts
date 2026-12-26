import { describe, expect, it } from "vitest";
import { parseAndValidateBillsCsv } from "@/lib/csv/bills-csv";
import {
  SAMPLE_ROOM_CSV_TEMPLATE,
  buildDatasetFromRoomCsv,
  parseAndValidateRoomCsv,
} from "@/lib/csv/rooms-csv";
import {
  EDITABLE_ITEMIZED_TARIFF_TEMPLATE,
  calculateBill,
  resolveActiveRatePerKwh,
  runClientInvestigationEngine,
} from "@/lib/calculations/client-engine";
import { runHotelInvestigationEngine } from "@/lib/calculations";
import { resolveActiveBuildingModel } from "@/lib/calculations/active-model";
import {
  generateCustomHotelDataset,
  syncCustomBuildingWithBill,
} from "@/lib/simulation/custom-building";
import { buildHotelConservationActions } from "@/lib/recommendations/hotel-actions";
import { computeWholeBuildingSimulation } from "@/lib/simulation/hotel-savings-lab";
import {
  MANDATORY_REPORT_DISCLAIMER,
  buildAuditReportMarkdown,
} from "@/lib/report/build-report-markdown";
import { useInvestigationStore } from "@/store/investigationStore";
import { DEFAULT_GLOBAL_CONTROLS } from "@/store/simulationStore";

const UPLOADED_BILLS_CSV = [
  "bill_label,start_date,end_date,billing_days,total_kwh,total_bill_inr",
  "July 2026,2026-07-01,2026-07-30,30,1500,18000",
  "August 2026,2026-07-31,2026-09-04,36,2160,25920",
].join("\n");

describe("Uploaded CSV / OCR Sync Across Engine, Twin, Savings & Report", () => {
  const hotel = runHotelInvestigationEngine();

  it("recomputes KPIs, attribution, and effective ratePerKwh in uploaded_csv mode without leaking hotel rooms", () => {
    const parsed = parseAndValidateBillsCsv(UPLOADED_BILLS_CSV, "my-bills.csv");
    expect(parsed.valid).toBe(true);

    const engine = runClientInvestigationEngine({
      investigationId: "inv-upload-test",
      bills: parsed.records,
    });

    expect(engine.normalizedBills).toHaveLength(2);
    expect(engine.normalizedBills[1].dailyKwh).toBe(60); // 2160 / 36
    expect(engine.normalizedBills[1].effectiveRatePerKwh).toBe(12); // 25920 / 2160
    expect(engine.attribution?.totalBillDifferenceInr).toBe(7920);
    expect(engine.attribution?.isReconciled).toBe(true);
    // Building-level CSV must never emit hotel-only unoccupied AC or overnight sub-findings
    expect(engine.anomalies.some((a) => a.type === "unoccupied_ac_operation")).toBe(false);
    expect(engine.anomalies.some((a) => a.type === "overnight_baseload_jump")).toBe(false);

    const activeModel = resolveActiveBuildingModel({
      dataSourceMode: "uploaded_csv",
      hotelDataset: hotel.dataset,
      customBuilding: null,
      targetBillLabel: "August 2026",
      actualBilledDailyKwh: 60,
    });
    expect(activeModel).toBeNull();
  });

  it("syncs investigationStore activeBills, derived tariff rate, and OCR appendBillPeriod cleanly", () => {
    const store = useInvestigationStore.getState();
    store.hydrateFromServer({
      investigationId: hotel.investigationId,
      dataset: hotel.dataset,
      reconciliation: hotel.reconciliation,
      normalizedBills: hotel.normalizedBills,
      attribution: hotel.attribution,
      anomalies: hotel.anomalies,
      currentTariffBreakdown: hotel.currentTariffBreakdown,
      exhibits: hotel.exhibits,
    });

    const parsed = parseAndValidateBillsCsv(UPLOADED_BILLS_CSV, "my-bills.csv");
    store.applyUploadedBills(parsed.records, "my-bills.csv");

    let nextState = useInvestigationStore.getState();
    expect(nextState.dataSourceMode).toBe("uploaded_csv");
    expect(nextState.tariffConfig.flatRatePerKwh).toBe(12);
    expect(nextState.attribution?.totalBillDifferenceInr).toBe(7920);

    // Append an OCR-scanned September period (₹12/kWh -> 1200 kWh, ₹14400)
    const appendRes = store.appendBillPeriod(
      {
        id: "ocr-sep-2026",
        billLabel: "September 2026",
        startDate: "2026-09-05",
        endDate: "2026-10-04",
        billingDays: 30,
        totalKwh: 1200,
        totalBillInr: 14400,
        tariffRatePerKwh: 12,
        tariffCategory: "Commercial LT",
        syntheticData: false,
        sourceFile: "sep-bill.pdf",
      },
      "sep-bill.pdf"
    );
    expect(appendRes.ok).toBe(true);

    nextState = useInvestigationStore.getState();
    expect(nextState.activeBills).toHaveLength(3);
    expect(nextState.normalizedBills[2].billLabel).toBe("September 2026");
    expect(nextState.attribution?.currentBillLabel).toBe("September 2026");

    // Reset restores GreenStay Hotel Demo cleanly
    store.resetToHotelDemo();
    nextState = useInvestigationStore.getState();
    expect(nextState.dataSourceMode).toBe("hotel_demo");
    expect(nextState.tariffConfig.flatRatePerKwh).toBe(10);
    expect(nextState.activeBills).toHaveLength(6);
  });

  it("resolves itemized effective ratePerKwh when itemized tariff is active", () => {
    const itemizedBreakdown = calculateBill(2160, 36, EDITABLE_ITEMIZED_TARIFF_TEMPLATE);
    const rate = resolveActiveRatePerKwh({
      tariffConfig: EDITABLE_ITEMIZED_TARIFF_TEMPLATE,
      currentTariffBreakdown: itemizedBreakdown,
    });
    expect(rate).toBe(itemizedBreakdown.effectiveRatePerKwh);
    expect(rate).not.toBe(10);
  });

  it("syncs custom building gap analysis & Savings Lab / Report against uploaded bills with zero double-counting", () => {
    const custom = generateCustomHotelDataset(
      {
        name: "Coastal Inn",
        floors: 2,
        roomsPerFloor: 4,
        acCoverage: "all",
        hasWaterHeaters: false,
        hasReception: false,
        hasKitchen: false,
        assumedOccupancyPct: 75,
        assumedAcHoursPerDay: 2,
        assumedFanHoursPerDay: 8,
        actualBilledDailyKwh: 60,
        targetBillLabel: "August 2026",
      },
      hotel.dataset.replacementOptions
    );

    // Later user appends a September 2026 OCR period at 40 kWh/day
    const synced = syncCustomBuildingWithBill(custom, 40, "September 2026");
    expect(synced.gapAnalysis.actualBilledDailyKwh).toBe(40);
    expect(synced.gapAnalysis.unexplainedGapDailyKwh).toBe(
      Number((40 - synced.gapAnalysis.expectedModelledDailyKwh).toFixed(2))
    );
    expect(synced.operatingSchedules.months["September 2026"]).toBeDefined();

    const activeModel = resolveActiveBuildingModel({
      dataSourceMode: "uploaded_csv",
      hotelDataset: hotel.dataset,
      customBuilding: custom,
      targetBillLabel: "September 2026",
      actualBilledDailyKwh: 40,
    });
    expect(activeModel).not.toBeNull();
    expect(activeModel?.origin).toBe("custom_builder");

    // Simulation at ₹12/kWh with room shutdown + global delta must NOT double-count
    const simNoGlobal = computeWholeBuildingSimulation({
      appliances: activeModel!.appliances,
      operatingSchedules: activeModel!.operatingSchedules,
      occupancy: activeModel!.occupancy,
      replacementOptions: hotel.dataset.replacementOptions,
      previousBillLabel: "August 2026",
      targetBillLabel: "September 2026",
      roomOverrides: { "101": { acShutdown: true } },
      globalControls: DEFAULT_GLOBAL_CONTROLS,
      ratePerKwh: 12,
      daysPerMonth: 30,
    });

    const simAllShutdown = computeWholeBuildingSimulation({
      appliances: activeModel!.appliances,
      operatingSchedules: activeModel!.operatingSchedules,
      occupancy: activeModel!.occupancy,
      replacementOptions: hotel.dataset.replacementOptions,
      previousBillLabel: "August 2026",
      targetBillLabel: "September 2026",
      roomOverrides: Object.fromEntries(
        activeModel!.rooms.map((r) => [r.roomNumber, { acShutdown: true }])
      ),
      globalControls: { ...DEFAULT_GLOBAL_CONTROLS, acHoursDeltaPct: -50 },
      ratePerKwh: 12,
      daysPerMonth: 30,
    });

    // All ACs already shut down => global -50% AC hours must NOT subtract again
    expect(simAllShutdown.byCategory.find((c) => c.type === "ac")?.simulatedMonthlyKwh).toBe(0);
    expect(simNoGlobal.baselineMonthlyCostInr).toBe(
      Math.round(simNoGlobal.baselineMonthlyKwh * 12)
    );
  });

  it("derives conservation actions and report projections for uploaded Room CSV + uploaded bills", () => {
    const parsedBills = parseAndValidateBillsCsv(UPLOADED_BILLS_CSV, "my-bills.csv");
    const engine = runClientInvestigationEngine({
      investigationId: "inv-room-csv-sync",
      bills: parsedBills.records,
    });

    const parsedRooms = parseAndValidateRoomCsv(SAMPLE_ROOM_CSV_TEMPLATE);
    expect(parsedRooms.valid).toBe(true);

    const roomBuilding = buildDatasetFromRoomCsv({
      records: parsedRooms.records,
      fileName: "submeters.csv",
      targetBillLabel: "August 2026",
      actualBilledDailyKwh: engine.normalizedBills[1].dailyKwh,
      replacementOptions: hotel.dataset.replacementOptions,
    });

    const activeModel = resolveActiveBuildingModel({
      dataSourceMode: "uploaded_csv",
      hotelDataset: hotel.dataset,
      customBuilding: roomBuilding,
      targetBillLabel: "August 2026",
      actualBilledDailyKwh: 60,
    });
    expect(activeModel?.origin).toBe("uploaded_room_csv");

    // Works even with a single bill period (e.g. 1 OCR scan + Room CSV)
    const actions = buildHotelConservationActions({
      appliances: activeModel!.appliances,
      operatingSchedules: activeModel!.operatingSchedules,
      occupancy: activeModel!.occupancy,
      replacementOptions: hotel.dataset.replacementOptions,
      normalizedBills: [engine.normalizedBills[1]],
      anomalies: engine.anomalies,
      ratePerKwh: 12,
      daysPerMonth: 30,
    });

    // Sample Room CSV flags unoccupied rooms 103 (5h*1200W=6kWh/d) & 202 (4.5h*1200W=5.4kWh/d) => 11.4 kWh/d * 30 * ₹12 = ₹4,104/mo
    const unoccAction = actions.find((a) => a.id === "act-shutdown-unoccupied-acs");
    expect(unoccAction).toBeDefined();
    expect(unoccAction?.affectedRooms).toEqual(["103", "202"]);
    expect(unoccAction?.projectedMonthlySavingsInr).toBe(4104);

    const sim = computeWholeBuildingSimulation({
      appliances: activeModel!.appliances,
      operatingSchedules: activeModel!.operatingSchedules,
      occupancy: activeModel!.occupancy,
      replacementOptions: hotel.dataset.replacementOptions,
      previousBillLabel: "July 2026",
      targetBillLabel: "August 2026",
      roomOverrides: { "103": { acShutdown: true }, "202": { acShutdown: true } },
      globalControls: DEFAULT_GLOBAL_CONTROLS,
      ratePerKwh: 12,
      daysPerMonth: 30,
    });
    expect(sim.projectedMonthlySavingsInr).toBe(4104);

    // Report generated for uploaded CSV + Room CSV reflects custom building & ₹12/kWh
    const roomReportMd = buildAuditReportMarkdown({
      buildingName: activeModel!.building.name,
      locationLabel: "Uploaded Room CSV, Submeter Data",
      dataSourceMode: "uploaded_csv",
      originKind: activeModel!.origin,
      gapAnalysis: activeModel!.gapAnalysis,
      investigationId: "inv-room-csv-sync",
      normalizedBills: engine.normalizedBills,
      attribution: engine.attribution,
      anomalies: engine.anomalies,
      investigationResult: null,
      availableActions: actions,
      appliedActionIds: ["act-shutdown-unoccupied-acs"],
      simResult: sim,
      appliances: activeModel!.appliances,
      replacementOptions: hotel.dataset.replacementOptions,
      ratePerKwh: 12,
      beeSetpointPctPerDegree: 6,
      exhibits: engine.exhibits,
    });
    expect(roomReportMd).toContain(MANDATORY_REPORT_DISCLAIMER);
    expect(roomReportMd).toContain("₹12/kWh");
    expect(roomReportMd).toContain("₹4,104");
    expect(roomReportMd).toContain("Uploaded Bills + Room Submeter CSV");

    // Report generated for building-level CSV only must NOT include GreenStay's 177 appliances
    const buildingOnlyMd = buildAuditReportMarkdown({
      buildingName: "Uploaded Bills (my-bills.csv)",
      locationLabel: "Whole-building export",
      dataSourceMode: "uploaded_csv",
      originKind: "uploaded_csv",
      gapAnalysis: null,
      investigationId: "inv-upload-test",
      normalizedBills: engine.normalizedBills,
      attribution: engine.attribution,
      anomalies: engine.anomalies,
      investigationResult: null,
      availableActions: [],
      appliedActionIds: [],
      simResult: null,
      appliances: [],
      replacementOptions: hotel.dataset.replacementOptions,
      ratePerKwh: 12,
      beeSetpointPctPerDegree: 6,
      exhibits: engine.exhibits,
    });
    expect(buildingOnlyMd).toContain("None (whole-building bill upload");
    expect(buildingOnlyMd).toContain("No appliance-level actions available");
    expect(buildingOnlyMd).toContain("No AC appliance inventory active");
  });
});

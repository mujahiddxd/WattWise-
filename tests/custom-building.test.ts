import { describe, expect, it } from "vitest";
import { runHotelInvestigationEngine } from "@/lib/calculations";
import { generateCustomHotelDataset } from "@/lib/simulation/custom-building";
import { computeHotelSimulation } from "@/lib/simulation/hotel-sim";

describe("Custom 3D Building Builder & Unexplained Load Gap", () => {
  const { dataset } = runHotelInvestigationEngine();

  it("generates arbitrary building sizes with unique IDs and works inside computeHotelSimulation", () => {
    const custom = generateCustomHotelDataset(
      {
        name: "Sunrise Residency",
        floors: 3,
        roomsPerFloor: 6,
        acCoverage: "lower_half",
        hasWaterHeaters: true,
        hasReception: true,
        hasKitchen: false,
        assumedOccupancyPct: 75,
        assumedAcHoursPerDay: 3,
        assumedFanHoursPerDay: 8,
        actualBilledDailyKwh: 120,
        targetBillLabel: "August 2026",
      },
      dataset.replacementOptions
    );

    expect(custom.building.floors).toBe(3);
    expect(custom.building.roomsPerFloor).toBe(6);
    expect(custom.rooms).toHaveLength(18);
    expect(new Set(custom.appliances.map((a) => a.id)).size).toBe(custom.appliances.length);
    // Lower half of 3 floors = floors 1 & 2 (12 AC rooms), floor 3 = 6 non-AC rooms
    expect(custom.rooms.filter((r) => r.hasAC)).toHaveLength(12);
    expect(custom.rooms.filter((r) => !r.hasAC)).toHaveLength(6);

    const sim = computeHotelSimulation({
      rooms: custom.rooms,
      appliances: custom.appliances,
      occupancy: custom.occupancy,
      operatingSchedules: custom.operatingSchedules,
      replacementOptions: dataset.replacementOptions,
      targetBillLabel: "August 2026",
      roomOverrides: {},
    });
    expect(sim.roomSummaries).toHaveLength(18);
  });

  it("flags higher-than-expected actual bills as an unexplained daily kWh gap", () => {
    const custom = generateCustomHotelDataset({
      name: "Test Hostel",
      floors: 2,
      roomsPerFloor: 4,
      acCoverage: "none",
      hasWaterHeaters: false,
      hasReception: false,
      hasKitchen: false,
      assumedOccupancyPct: 70,
      assumedAcHoursPerDay: 0,
      assumedFanHoursPerDay: 6,
      actualBilledDailyKwh: 85,
      targetBillLabel: "August 2026",
    });

    expect(custom.gapAnalysis.gapStatus).toBe("higher_than_expected");
    expect(custom.gapAnalysis.unexplainedGapDailyKwh).toBeGreaterThan(50);
    expect(custom.building.disclaimer).toContain("USER-CONFIGURED MODELLED ESTIMATE");
  });
});

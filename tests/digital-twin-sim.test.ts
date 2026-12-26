import { describe, expect, it } from "vitest";
import { runHotelInvestigationEngine } from "@/lib/calculations";
import { computeHotelSimulation } from "@/lib/simulation/hotel-sim";

describe("Hotel Digital Twin simulation math", () => {
  const { dataset } = runHotelInvestigationEngine();

  it("models all 40 rooms and flags the exact 4 unoccupied AC anomaly rooms", () => {
    const sim = computeHotelSimulation({
      rooms: dataset.rooms,
      appliances: dataset.appliances,
      occupancy: dataset.occupancy,
      operatingSchedules: dataset.operatingSchedules,
      replacementOptions: dataset.replacementOptions,
      targetBillLabel: "August 2026",
      roomOverrides: {},
    });

    expect(sim.roomSummaries).toHaveLength(40);
    const anomalyRooms = sim.roomSummaries
      .filter((r) => r.status === "anomaly")
      .map((r) => r.room.roomNumber)
      .sort();
    expect(anomalyRooms).toEqual(["204", "207", "302", "305"]);
    expect(sim.totals.anomalyRoomCount).toBe(4);
    expect(sim.totals.monthlySavingsInr).toBe(0);
  });

  it("immediately reduces energy and flips Room 204 status to reduced when AC is shut down", () => {
    const sim = computeHotelSimulation({
      rooms: dataset.rooms,
      appliances: dataset.appliances,
      occupancy: dataset.occupancy,
      operatingSchedules: dataset.operatingSchedules,
      replacementOptions: dataset.replacementOptions,
      targetBillLabel: "August 2026",
      roomOverrides: {
        "204": { acShutdown: true },
      },
      ratePerKwh: 10,
      daysPerMonth: 30,
    });

    const room204 = sim.roomMap["204"];
    expect(room204.status).toBe("reduced");
    expect(room204.simulatedAcHours).toBe(0);
    expect(room204.dailySavingsKwh).toBe(4.2);
    expect(room204.monthlySavingsInr).toBe(1260);
    expect(sim.totals.anomalyRoomCount).toBe(3);
    expect(sim.totals.reducedRoomCount).toBe(1);
    expect(sim.totals.monthlySavingsInr).toBe(1260);
  });

  it("applies editable BEE setpoint reduction and replacement fan wattage locally", () => {
    const sim = computeHotelSimulation({
      rooms: dataset.rooms,
      appliances: dataset.appliances,
      occupancy: dataset.occupancy,
      operatingSchedules: dataset.operatingSchedules,
      replacementOptions: dataset.replacementOptions,
      targetBillLabel: "August 2026",
      roomOverrides: {
        "204": { acSetpointDeltaC: 2, fanOptionId: "opt-fan-bldc-atomberg" },
      },
      beeSetpointPctPerDegree: 6,
    });
    const room204 = sim.roomMap["204"];
    expect(room204.status).toBe("reduced");
    expect(room204.dailySavingsKwh).toBeGreaterThan(0.5);
  });
});

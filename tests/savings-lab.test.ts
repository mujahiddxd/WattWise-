import { describe, expect, it } from "vitest";
import { runHotelInvestigationEngine } from "@/lib/calculations";
import { buildHotelConservationActions } from "@/lib/recommendations/hotel-actions";
import {
  buildBudgetPlan,
  computeWholeBuildingSimulation,
} from "@/lib/simulation/hotel-savings-lab";
import { DEFAULT_GLOBAL_CONTROLS } from "@/store/simulationStore";

describe("Phase 8–10 Savings Lab engine & Budget Planner", () => {
  const { dataset, normalizedBills, anomalies } = runHotelInvestigationEngine();
  const actions = buildHotelConservationActions({
    appliances: dataset.appliances,
    operatingSchedules: dataset.operatingSchedules,
    occupancy: dataset.occupancy,
    replacementOptions: dataset.replacementOptions,
    normalizedBills,
    anomalies,
    ratePerKwh: 10,
    daysPerMonth: 30,
  });

  it("computes exact 30-day baseline equivalent (3,500 kWh / ₹35,000)", () => {
    const sim = computeWholeBuildingSimulation({
      appliances: dataset.appliances,
      operatingSchedules: dataset.operatingSchedules,
      occupancy: dataset.occupancy,
      replacementOptions: dataset.replacementOptions,
      previousBillLabel: "July 2026",
      targetBillLabel: "August 2026",
      roomOverrides: {},
      globalControls: DEFAULT_GLOBAL_CONTROLS,
      ratePerKwh: 10,
      daysPerMonth: 30,
    });

    expect(sim.baselineMonthlyKwh).toBe(3500);
    expect(sim.baselineMonthlyCostInr).toBe(35000);
    expect(sim.projectedMonthlySavingsInr).toBe(0);
    expect(sim.label).toBe("ESTIMATED_PROJECTION");
  });

  it("combines unoccupied AC shutdown + overnight schedule optimization without double-counting", () => {
    const sim = computeWholeBuildingSimulation({
      appliances: dataset.appliances,
      operatingSchedules: dataset.operatingSchedules,
      occupancy: dataset.occupancy,
      replacementOptions: dataset.replacementOptions,
      previousBillLabel: "July 2026",
      targetBillLabel: "August 2026",
      roomOverrides: {
        "204": { acShutdown: true },
        "207": { acShutdown: true },
        "302": { acShutdown: true },
        "305": { acShutdown: true },
      },
      globalControls: {
        ...DEFAULT_GLOBAL_CONTROLS,
        optimizeOvernightSchedules: true,
      },
      ratePerKwh: 10,
      daysPerMonth: 30,
    });

    // Unoccupied ACs: 378 kWh; excess fans: 50 kWh (60*30/36); excess LEDs: 42 kWh (50.4*30/36) => 470 kWh / ₹4,700
    expect(sim.projectedMonthlyKwhSavings).toBe(470);
    expect(sim.projectedMonthlySavingsInr).toBe(4700);
    expect(sim.projectedAnnualSavingsInr).toBe(56400);
    expect(sim.simulatedMonthlyKwh).toBe(3030);
  });

  it("never produces negative projected consumption even under extreme sliders", () => {
    const sim = computeWholeBuildingSimulation({
      appliances: dataset.appliances,
      operatingSchedules: dataset.operatingSchedules,
      occupancy: dataset.occupancy,
      replacementOptions: dataset.replacementOptions,
      previousBillLabel: "July 2026",
      targetBillLabel: "August 2026",
      roomOverrides: {},
      globalControls: {
        acHoursDeltaPct: -100,
        acSetpointDeltaC: 6,
        lightingHoursDelta: -24,
        occupancyScalePct: 50,
        waterHeaterHoursDelta: -24,
        optimizeOvernightSchedules: true,
      },
    });
    expect(sim.simulatedMonthlyKwh).toBeGreaterThanOrEqual(0);
    for (const c of sim.byCategory) {
      expect(c.simulatedMonthlyKwh).toBeGreaterThanOrEqual(0);
    }
  });

  it("filters budget plans cleanly prioritizing zero-cost actions first", () => {
    const basic = buildBudgetPlan(0, actions, "Basic");
    expect(basic.totalInvestmentInr).toBe(0);
    expect(basic.actions.every((a) => a.investmentInr === 0)).toBe(true);
    expect(basic.paybackMonths).toBe(0);

    const advanced = buildBudgetPlan(50000, actions, "Advanced");
    expect(advanced.totalInvestmentInr).toBeLessThanOrEqual(50000);
    expect(advanced.actions).toHaveLength(3);
    expect(advanced.paybackMonths).not.toBeNull();
    expect(advanced.projectedMonthlySavingsInr).toBeGreaterThan(basic.projectedMonthlySavingsInr);
  });
});

import { describe, expect, it } from "vitest";
import {
  DEFAULT_CEA_EMISSION_FACTOR_KG_PER_KWH,
  classifyConservationTag,
  computeNextBillVerification,
  estimateCarbonImpact,
} from "@/lib/calculations/climate";
import type { ConservationAction, NormalizedBillRecord } from "@/types";

function makeBill(overrides: Partial<NormalizedBillRecord>): NormalizedBillRecord {
  return {
    id: "b1",
    billLabel: "August 2026",
    startDate: "2026-07-31",
    endDate: "2026-09-04",
    billingDays: 36,
    totalKwh: 4200,
    totalBillInr: 42000,
    tariffRatePerKwh: 10,
    tariffCategory: "Commercial LT",
    syntheticData: true,
    sourceFile: "bills.csv",
    dailyKwh: 116.67,
    dailyCostInr: 1166.67,
    effectiveRatePerKwh: 10,
    ...overrides,
  };
}

describe("Climate impact & next-bill verification engine", () => {
  it("estimates CO2 using CEA v22.0 default (0.675 kg/kWh)", () => {
    expect(DEFAULT_CEA_EMISSION_FACTOR_KG_PER_KWH).toBe(0.675);
    const res = estimateCarbonImpact(600);
    expect(res.kgCo2).toBe(405);
    expect(res.tonnesCo2).toBe(0.405);
  });

  it("handles zero/negative kWh safely", () => {
    const res = estimateCarbonImpact(-100, 0.675);
    expect(res.kgCo2).toBe(0);
    expect(res.tonnesCo2).toBe(0);
  });

  it("computes normalized August -> September reduction accurately", () => {
    const aug = makeBill({
      id: "aug",
      billLabel: "August 2026",
      billingDays: 36,
      totalKwh: 4200,
      dailyKwh: 116.67,
    });
    const sep = makeBill({
      id: "sep",
      billLabel: "September 2026",
      startDate: "2026-09-05",
      endDate: "2026-10-04",
      billingDays: 30,
      totalKwh: 3120,
      totalBillInr: 31200,
      dailyKwh: 104,
    });

    const v = computeNextBillVerification({
      baselineBill: aug,
      verificationBill: sep,
      projectedMonthlyKwhReduction: 400,
      emissionFactorKgPerKwh: 0.675,
    });

    expect(v.status).toBe("reduced");
    expect(v.baselineDailyKwh).toBe(116.67);
    expect(v.measuredDailyKwh).toBe(104);
    expect(v.measuredDeltaDailyKwh).toBe(-12.67);
    expect(v.measuredMonthlyEquivalentKwhReduction).toBe(380);
    expect(v.avoidedKgCo2Per30d).toBe(256.5);
  });

  it("classifies conservation tags cleanly", () => {
    const base: ConservationAction = {
      id: "act-shutdown-unoccupied-acs",
      title: "Reduce AC use",
      category: "schedule_shutdown",
      affectedApplianceIds: [],
      affectedRooms: [],
      explanation: "",
      estimatedDailyKwhReduction: 1,
      estimatedMonthlyKwhReduction: 30,
      investmentInr: 0,
      projectedMonthlySavingsInr: 300,
      projectedAnnualSavingsInr: 3600,
      paybackMonths: 0,
      recoversInvestment: true,
      evidenceIds: [],
      assumptionNote: "",
    };

    expect(classifyConservationTag(base)).toBe("zero_cost_habit");
    expect(
      classifyConservationTag({
        ...base,
        id: "act-replace-10-fans-bldc",
        category: "appliance_replacement",
      })
    ).toBe("bee_upgrade");
    expect(
      classifyConservationTag({
        ...base,
        id: "plan-cap-peak-demand",
        title: "Stagger Heavy Loads Below Sanctioned Load",
      })
    ).toBe("peak_shift");
    expect(
      classifyConservationTag({
        ...base,
        id: "plan-raise-ac-setpoint-24c",
        category: "schedule_optimization",
      })
    ).toBe("schedule_fix");
  });
});

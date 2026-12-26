import type {
  ApplianceRecord,
  ApplianceType,
  ConservationAction,
  OccupancyRecord,
  OperatingSchedulesFile,
  ReplacementOption,
} from "@/types";
import type {
  GlobalSimulatorControls,
  RoomSimulationOverride,
} from "@/store/simulationStore";
import { calculateApplianceEnergy } from "@/lib/calculations/appliance-energy";
import { roundTo } from "@/lib/calculations/normalization";
import { calculateAcSetpointSavings, calculatePayback } from "@/lib/calculations/savings";

export interface WholeBuildingSimResult {
  baselineMonthlyKwh: number;
  simulatedMonthlyKwh: number;
  baselineMonthlyCostInr: number;
  simulatedMonthlyCostInr: number;
  projectedMonthlyKwhSavings: number;
  projectedMonthlySavingsInr: number;
  projectedAnnualSavingsInr: number;
  byCategory: Array<{
    type: ApplianceType;
    label: string;
    baselineMonthlyKwh: number;
    simulatedMonthlyKwh: number;
  }>;
  label: "ESTIMATED_PROJECTION";
}

const CATEGORY_LABELS: Record<ApplianceType, string> = {
  ac: "ACs",
  fan: "Fans",
  water_heater: "Geysers",
  refrigerator: "Fridges",
  tv: "TVs",
  led: "LEDs",
};

/**
 * Whole-building deterministic conservation simulator (zero AI calls).
 * Computes baseline vs simulated energy from the immutable original dataset,
 * avoiding double-counting between room overrides and global controls.
 */
export function computeWholeBuildingSimulation(params: {
  appliances: ApplianceRecord[];
  operatingSchedules: OperatingSchedulesFile;
  occupancy: OccupancyRecord[];
  replacementOptions: ReplacementOption[];
  previousBillLabel: string;
  targetBillLabel: string;
  roomOverrides: Record<string, RoomSimulationOverride>;
  globalControls: GlobalSimulatorControls;
  beeSetpointPctPerDegree?: number;
  ratePerKwh?: number;
  daysPerMonth?: number;
}): WholeBuildingSimResult {
  const {
    appliances,
    operatingSchedules,
    replacementOptions,
    previousBillLabel,
    targetBillLabel,
    roomOverrides,
    globalControls,
    beeSetpointPctPerDegree = 6,
    ratePerKwh = 10,
    daysPerMonth = 30,
  } = params;

  const optMap = new Map(replacementOptions.map((o) => [o.id, o]));
  const currMonth =
    operatingSchedules.months[targetBillLabel] ??
    Object.values(operatingSchedules.months)[0];
  const prevMonth = operatingSchedules.months[previousBillLabel];
  const currSchedMap = new Map((currMonth?.schedules ?? []).map((s) => [s.applianceId, s]));
  const prevSchedMap = new Map((prevMonth?.schedules ?? []).map((s) => [s.applianceId, s]));

  const baseByType: Record<ApplianceType, number> = {
    ac: 0,
    fan: 0,
    water_heater: 0,
    refrigerator: 0,
    tv: 0,
    led: 0,
  };
  const simByType: Record<ApplianceType, number> = {
    ac: 0,
    fan: 0,
    water_heater: 0,
    refrigerator: 0,
    tv: 0,
    led: 0,
  };

  const occupancyScale = Math.max(0.5, Math.min(1, globalControls.occupancyScalePct / 100));

  for (const app of appliances) {
    const sched = currSchedMap.get(app.id);
    const prevSched = prevSchedMap.get(app.id);
    const baseHours = sched?.dailyOperatingHours ?? 0;
    const baseKwh = calculateApplianceEnergy(app.avgOperatingPowerWatts, baseHours, daysPerMonth);
    baseByType[app.type] += baseKwh;

    const roomOv = app.roomNumber ? roomOverrides[app.roomNumber] : undefined;
    let simWatts = app.avgOperatingPowerWatts;
    let simHours = baseHours;

    if (app.type === "ac") {
      const optId = roomOv?.acOptionId ?? globalControls.acOptionId;
      if (optId && optMap.has(optId)) {
        simWatts = optMap.get(optId)!.avgOperatingPowerWatts;
      }
      if (roomOv?.acShutdown) {
        simHours = 0;
      } else if (roomOv?.acDailyHours !== undefined) {
        simHours = roomOv.acDailyHours;
      } else {
        simHours = baseHours * (1 + globalControls.acHoursDeltaPct / 100) * occupancyScale;
      }
      simHours = Math.max(0, Math.min(24, simHours));
      let simKwh = calculateApplianceEnergy(simWatts, simHours, daysPerMonth);
      const setpointShift = (roomOv?.acSetpointDeltaC ?? 0) + globalControls.acSetpointDeltaC;
      if (setpointShift !== 0 && simKwh > 0) {
        simKwh = calculateAcSetpointSavings(simKwh, setpointShift, beeSetpointPctPerDegree)
          .projectedAcKwh;
      }
      simByType.ac += Math.max(0, simKwh);
    } else if (app.type === "fan") {
      const optId = roomOv?.fanOptionId ?? globalControls.fanOptionId;
      if (optId && optMap.has(optId)) {
        simWatts = optMap.get(optId)!.avgOperatingPowerWatts;
      }
      if (globalControls.optimizeOvernightSchedules && prevSched) {
        simHours = Math.min(simHours, prevSched.dailyOperatingHours);
      }
      simByType.fan += Math.max(0, calculateApplianceEnergy(simWatts, simHours, daysPerMonth));
    } else if (app.type === "led") {
      if (globalControls.optimizeOvernightSchedules && prevSched) {
        simHours = Math.min(simHours, prevSched.dailyOperatingHours);
      }
      simHours = Math.max(0, Math.min(24, simHours + globalControls.lightingHoursDelta));
      simByType.led += Math.max(0, calculateApplianceEnergy(simWatts, simHours, daysPerMonth));
    } else if (app.type === "water_heater") {
      simHours = Math.max(
        0,
        Math.min(24, (simHours + globalControls.waterHeaterHoursDelta) * occupancyScale)
      );
      simByType.water_heater += Math.max(
        0,
        calculateApplianceEnergy(simWatts, simHours, daysPerMonth)
      );
    } else if (app.type === "tv") {
      simHours = Math.max(0, Math.min(24, simHours * occupancyScale));
      simByType.tv += Math.max(0, calculateApplianceEnergy(simWatts, simHours, daysPerMonth));
    } else {
      // Refrigerators run continuously regardless of occupancy
      simByType.refrigerator += baseKwh;
    }
  }

  const types: ApplianceType[] = ["ac", "fan", "water_heater", "refrigerator", "tv", "led"];
  const byCategory = types.map((type) => ({
    type,
    label: CATEGORY_LABELS[type],
    baselineMonthlyKwh: roundTo(baseByType[type], 2),
    simulatedMonthlyKwh: roundTo(simByType[type], 2),
  }));

  const baselineMonthlyKwh = roundTo(
    Object.values(baseByType).reduce((s, v) => s + v, 0),
    2
  );
  const simulatedMonthlyKwh = roundTo(
    Math.max(
      0,
      Object.values(simByType).reduce((s, v) => s + v, 0)
    ),
    2
  );
  const baselineMonthlyCostInr = roundTo(baselineMonthlyKwh * ratePerKwh, 0);
  const simulatedMonthlyCostInr = roundTo(simulatedMonthlyKwh * ratePerKwh, 0);
  const projectedMonthlyKwhSavings = roundTo(baselineMonthlyKwh - simulatedMonthlyKwh, 2);
  const projectedMonthlySavingsInr = roundTo(baselineMonthlyCostInr - simulatedMonthlyCostInr, 0);

  return {
    baselineMonthlyKwh,
    simulatedMonthlyKwh,
    baselineMonthlyCostInr,
    simulatedMonthlyCostInr,
    projectedMonthlyKwhSavings,
    projectedMonthlySavingsInr,
    projectedAnnualSavingsInr: roundTo(projectedMonthlySavingsInr * 12, 0),
    byCategory,
    label: "ESTIMATED_PROJECTION",
  };
}

export interface BudgetPlanOption {
  id: string;
  tierLabel: string;
  maxBudgetInr: number;
  totalInvestmentInr: number;
  projectedMonthlySavingsInr: number;
  projectedAnnualSavingsInr: number;
  paybackMonths: number | null;
  recoversInvestment: boolean;
  actions: ConservationAction[];
}

/**
 * Deterministic budget-based planner (PLAN.md Section 17).
 * Prioritizes zero-cost actions first, filters by investment ceiling,
 * avoids conflicting/duplicate replacements, and makes zero AI calls.
 */
export function buildBudgetPlan(
  maxBudgetInr: number,
  availableActions: ConservationAction[],
  tierLabel = `Budget ≤ ₹${maxBudgetInr.toLocaleString("en-IN")}`
): BudgetPlanOption {
  const safeBudget = Math.max(0, maxBudgetInr);
  // Zero-cost operational actions always come first; paid upgrades sorted by highest monthly savings per rupee
  const sorted = [...availableActions].sort((a, b) => {
    if (a.investmentInr === 0 && b.investmentInr > 0) return -1;
    if (b.investmentInr === 0 && a.investmentInr > 0) return 1;
    const roiA = a.investmentInr > 0 ? a.projectedMonthlySavingsInr / a.investmentInr : Infinity;
    const roiB = b.investmentInr > 0 ? b.projectedMonthlySavingsInr / b.investmentInr : Infinity;
    return roiB - roiA;
  });

  const chosen: ConservationAction[] = [];
  const usedIds = new Set<string>();
  let remaining = safeBudget;
  let totalInvestment = 0;
  let monthlySavings = 0;

  for (const act of sorted) {
    if (usedIds.has(act.id)) continue;
    if (act.investmentInr <= remaining) {
      chosen.push(act);
      usedIds.add(act.id);
      remaining -= act.investmentInr;
      totalInvestment += act.investmentInr;
      monthlySavings += act.projectedMonthlySavingsInr;
    }
  }

  const roundedMonthly = roundTo(monthlySavings, 0);
  const payback = calculatePayback(totalInvestment, roundedMonthly);

  return {
    id: `plan-${safeBudget}`,
    tierLabel,
    maxBudgetInr: safeBudget,
    totalInvestmentInr: totalInvestment,
    projectedMonthlySavingsInr: roundedMonthly,
    projectedAnnualSavingsInr: roundTo(roundedMonthly * 12, 0),
    paybackMonths: payback.paybackMonths,
    recoversInvestment: payback.recoversInvestment,
    actions: chosen,
  };
}

import type {
  ApplianceRecord,
  OccupancyRecord,
  OperatingSchedulesFile,
  ReplacementOption,
  RoomRecord,
} from "@/types";
import type { RoomSimulationOverride } from "@/store/simulationStore";
import { calculateApplianceEnergy } from "@/lib/calculations/appliance-energy";
import { calculateAcSetpointSavings } from "@/lib/calculations/savings";
import { roundTo } from "@/lib/calculations/normalization";

export type RoomEnergyStatus = "normal" | "elevated" | "anomaly" | "reduced" | "insufficient";

export const ROOM_STATUS_COLORS: Record<RoomEnergyStatus, string> = {
  normal: "#22C55E",
  elevated: "#FACC15",
  anomaly: "#FF4D4D",
  reduced: "#3B82F6",
  insufficient: "#9CA3AF",
};

export interface SimulatedRoomSummary {
  room: RoomRecord;
  occupied: boolean;
  occupancyNotes?: string;
  acAppliance?: ApplianceRecord;
  fanAppliance?: ApplianceRecord;
  baselineAcHours: number;
  simulatedAcHours: number;
  wallClockOnHours: number;
  setpointDeltaC: number;
  baselineDailyKwh: number;
  simulatedDailyKwh: number;
  dailySavingsKwh: number;
  monthlySavingsInr: number;
  status: RoomEnergyStatus;
  statusLabel: string;
  isModified: boolean;
}

export function computeHotelSimulation(params: {
  rooms: RoomRecord[];
  appliances: ApplianceRecord[];
  occupancy: OccupancyRecord[];
  operatingSchedules: OperatingSchedulesFile;
  replacementOptions: ReplacementOption[];
  targetBillLabel: string;
  roomOverrides: Record<string, RoomSimulationOverride>;
  beeSetpointPctPerDegree?: number;
  ratePerKwh?: number;
  daysPerMonth?: number;
}): {
  roomSummaries: SimulatedRoomSummary[];
  roomMap: Record<string, SimulatedRoomSummary>;
  totals: {
    baselineDailyKwh: number;
    simulatedDailyKwh: number;
    dailySavingsKwh: number;
    monthlySavingsKwh: number;
    monthlySavingsInr: number;
    annualSavingsInr: number;
    anomalyRoomCount: number;
    reducedRoomCount: number;
  };
} {
  const {
    rooms,
    appliances,
    occupancy,
    operatingSchedules,
    replacementOptions,
    targetBillLabel,
    roomOverrides,
    beeSetpointPctPerDegree = 6,
    ratePerKwh = 10,
    daysPerMonth = 30,
  } = params;

  const appMap = new Map(appliances.map((a) => [a.id, a]));
  const optMap = new Map(replacementOptions.map((o) => [o.id, o]));
  const monthSched = operatingSchedules.months[targetBillLabel];
  const schedMap = new Map((monthSched?.schedules ?? []).map((s) => [s.applianceId, s]));
  const occRecord = occupancy.find((o) => o.billLabel === targetBillLabel);

  const roomSummaries: SimulatedRoomSummary[] = [];
  const roomMap: Record<string, SimulatedRoomSummary> = {};

  let totalBaselineDaily = 0;
  let totalSimDaily = 0;
  let anomalyRoomCount = 0;
  let reducedRoomCount = 0;

  for (const room of rooms) {
    const occInfo = occRecord?.roomOccupancy[room.roomNumber];
    const occupied = occInfo?.occupied ?? true;
    const override = roomOverrides[room.roomNumber] ?? {};

    let baselineDailyKwh = 0;
    let simulatedDailyKwh = 0;
    let baselineAcHours = 0;
    let simulatedAcHours = 0;
    let wallClockOnHours = 0;
    let acAppliance: ApplianceRecord | undefined;
    let fanAppliance: ApplianceRecord | undefined;

    for (const appId of room.applianceIds) {
      const app = appMap.get(appId);
      if (!app) continue;
      const sched = schedMap.get(appId);
      const baseHours = sched?.dailyOperatingHours ?? 0;
      const baseKwh = calculateApplianceEnergy(app.avgOperatingPowerWatts, baseHours, 1);
      baselineDailyKwh += baseKwh;

      if (app.type === "ac") {
        acAppliance = app;
        baselineAcHours = baseHours;
        wallClockOnHours = sched?.wallClockOnHours ?? 0;
        const simHours = override.acShutdown
          ? 0
          : override.acDailyHours !== undefined
            ? override.acDailyHours
            : baseHours;
        simulatedAcHours = simHours;

        const altAc = override.acOptionId ? optMap.get(override.acOptionId) : undefined;
        const watts = altAc ? altAc.avgOperatingPowerWatts : app.avgOperatingPowerWatts;
        let simAcKwh = calculateApplianceEnergy(watts, simHours, 1);
        if ((override.acSetpointDeltaC ?? 0) !== 0 && simAcKwh > 0) {
          simAcKwh = calculateAcSetpointSavings(
            simAcKwh,
            override.acSetpointDeltaC ?? 0,
            beeSetpointPctPerDegree
          ).projectedAcKwh;
        }
        simulatedDailyKwh += simAcKwh;
      } else if (app.type === "fan") {
        fanAppliance = app;
        const altFan = override.fanOptionId ? optMap.get(override.fanOptionId) : undefined;
        const watts = altFan ? altFan.avgOperatingPowerWatts : app.avgOperatingPowerWatts;
        simulatedDailyKwh += calculateApplianceEnergy(watts, baseHours, 1);
      } else {
        simulatedDailyKwh += baseKwh;
      }
    }

    const dailySavingsKwh = Math.max(0, baselineDailyKwh - simulatedDailyKwh);
    const isModified = Math.abs(baselineDailyKwh - simulatedDailyKwh) > 0.005 || Boolean(override.acShutdown);
    const isUnoccupiedAcAnomaly = !occupied && simulatedAcHours > 1;
    const isElevated = occupied && simulatedAcHours > 2.2;

    let status: RoomEnergyStatus = "normal";
    let statusLabel = "Expected consumption";
    if (!occInfo) {
      status = "insufficient";
      statusLabel = "Insufficient occupancy data";
    } else if (isModified && simulatedDailyKwh < baselineDailyKwh - 0.005) {
      status = "reduced";
      statusLabel = "Projected reduction (Simulated)";
      reducedRoomCount += 1;
    } else if (isUnoccupiedAcAnomaly) {
      status = "anomaly";
      statusLabel = "Potential unnecessary AC usage";
      anomalyRoomCount += 1;
    } else if (isElevated) {
      status = "elevated";
      statusLabel = "Elevated cooling load";
    }

    totalBaselineDaily += baselineDailyKwh;
    totalSimDaily += simulatedDailyKwh;

    const summary: SimulatedRoomSummary = {
      room,
      occupied,
      occupancyNotes: occInfo?.notes,
      acAppliance,
      fanAppliance,
      baselineAcHours: roundTo(baselineAcHours, 2),
      simulatedAcHours: roundTo(simulatedAcHours, 2),
      wallClockOnHours: roundTo(wallClockOnHours, 1),
      setpointDeltaC: override.acSetpointDeltaC ?? 0,
      baselineDailyKwh: roundTo(baselineDailyKwh, 2),
      simulatedDailyKwh: roundTo(simulatedDailyKwh, 2),
      dailySavingsKwh: roundTo(dailySavingsKwh, 2),
      monthlySavingsInr: roundTo(dailySavingsKwh * daysPerMonth * ratePerKwh, 0),
      status,
      statusLabel,
      isModified,
    };

    roomSummaries.push(summary);
    roomMap[room.roomNumber] = summary;
  }

  const dailySavingsKwh = Math.max(0, totalBaselineDaily - totalSimDaily);
  const monthlySavingsKwh = dailySavingsKwh * daysPerMonth;
  const monthlySavingsInr = monthlySavingsKwh * ratePerKwh;

  return {
    roomSummaries,
    roomMap,
    totals: {
      baselineDailyKwh: roundTo(totalBaselineDaily, 2),
      simulatedDailyKwh: roundTo(totalSimDaily, 2),
      dailySavingsKwh: roundTo(dailySavingsKwh, 2),
      monthlySavingsKwh: roundTo(monthlySavingsKwh, 2),
      monthlySavingsInr: roundTo(monthlySavingsInr, 0),
      annualSavingsInr: roundTo(monthlySavingsInr * 12, 0),
      anomalyRoomCount,
      reducedRoomCount,
    },
  };
}

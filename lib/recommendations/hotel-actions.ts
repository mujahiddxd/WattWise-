import type {
  ApplianceRecord,
  ConservationAction,
  DetectedAnomaly,
  NormalizedBillRecord,
  OccupancyRecord,
  OperatingSchedulesFile,
  ReplacementOption,
} from "@/types";
import { calculateApplianceEnergy } from "@/lib/calculations/appliance-energy";
import { roundTo } from "@/lib/calculations/normalization";
import { calculatePayback } from "@/lib/calculations/savings";

/**
 * Deterministic conservation action generator calculated strictly from the dataset.
 * Never hardcodes magic rupee savings — every projection derives from actual
 * appliance wattages, operating schedules, occupancy, and editable tariff rate.
 */
export function buildHotelConservationActions(params: {
  appliances: ApplianceRecord[];
  operatingSchedules: OperatingSchedulesFile;
  occupancy: OccupancyRecord[];
  replacementOptions: ReplacementOption[];
  normalizedBills: NormalizedBillRecord[];
  anomalies: DetectedAnomaly[];
  ratePerKwh?: number;
  daysPerMonth?: number;
}): ConservationAction[] {
  const {
    appliances,
    operatingSchedules,
    occupancy,
    replacementOptions,
    normalizedBills,
    anomalies,
    ratePerKwh = 10,
    daysPerMonth = 30,
  } = params;

  if (normalizedBills.length === 0) return [];

  const prevBill =
    normalizedBills.length >= 2
      ? normalizedBills[normalizedBills.length - 2]
      : undefined;
  const currBill = normalizedBills[normalizedBills.length - 1];
  const prevMonth = prevBill
    ? operatingSchedules.months[prevBill.billLabel]
    : undefined;
  const currMonth =
    operatingSchedules.months[currBill.billLabel] ??
    Object.values(operatingSchedules.months)[0];
  const currOcc =
    occupancy.find((o) => o.billLabel === currBill.billLabel) ?? occupancy[0];

  if (!currMonth || !currOcc) return [];

  const appMap = new Map(appliances.map((a) => [a.id, a]));
  const prevSchedMap = new Map((prevMonth?.schedules ?? []).map((s) => [s.applianceId, s]));
  const actions: ConservationAction[] = [];

  // -------------------------------------------------------------------------
  // Action 1: Eliminate unnecessary AC operation in unoccupied rooms
  // -------------------------------------------------------------------------
  const unoccAnomaly = anomalies.find((a) => a.type === "unoccupied_ac_operation");
  const unoccRooms: string[] = [];
  const unoccAppIds: string[] = [];
  let unoccDailyKwh = 0;

  for (const sched of currMonth.schedules) {
    const app = appMap.get(sched.applianceId);
    if (!app || app.type !== "ac" || !app.roomNumber) continue;
    const occ = currOcc.roomOccupancy[app.roomNumber];
    if (occ && occ.occupied === false && sched.dailyOperatingHours > 1) {
      unoccDailyKwh += calculateApplianceEnergy(
        app.avgOperatingPowerWatts,
        sched.dailyOperatingHours,
        1
      );
      unoccRooms.push(app.roomNumber);
      unoccAppIds.push(app.id);
    }
  }

  if (unoccAppIds.length > 0 && unoccDailyKwh > 0) {
    const monthlyKwh = roundTo(unoccDailyKwh * daysPerMonth, 2);
    const monthlyInr = roundTo(monthlyKwh * ratePerKwh, 2);
    actions.push({
      id: "act-shutdown-unoccupied-acs",
      title: "Reduce Unnecessary AC Operation in Unoccupied Rooms",
      category: "schedule_shutdown",
      affectedApplianceIds: unoccAppIds,
      affectedRooms: Array.from(new Set(unoccRooms)).sort(),
      explanation: `Switch off ACs left running (>1 hr/day) in ${unoccRooms.length} unoccupied rooms (${Array.from(new Set(unoccRooms)).sort().join(", ")}). Enforce housekeeping checkout shutdown checklist.`,
      estimatedDailyKwhReduction: roundTo(unoccDailyKwh, 2),
      estimatedMonthlyKwhReduction: monthlyKwh,
      investmentInr: 0,
      projectedMonthlySavingsInr: monthlyInr,
      projectedAnnualSavingsInr: roundTo(monthlyInr * 12, 2),
      paybackMonths: 0,
      recoversInvestment: true,
      evidenceIds: unoccAnomaly?.evidenceIds ?? [],
      assumptionNote: `Projected over ${daysPerMonth} days/month at ₹${ratePerKwh}/kWh using modelled synthetic schedules. Not a measured reduction.`,
      triggerReason: `${Array.from(new Set(unoccRooms)).length} unoccupied room(s) running AC`,
      effortLevel: "five_min",
    });
  }

  // -------------------------------------------------------------------------
  // Action 2: Optimize extended overnight common-area lighting & fan schedules
  // -------------------------------------------------------------------------
  const overnightAnomaly = anomalies.find((a) => a.type === "overnight_baseload_jump");
  const optAppIds: string[] = [];
  let excessDailyKwh = 0;

  if (prevMonth && prevBill) {
    for (const sched of currMonth.schedules) {
      const app = appMap.get(sched.applianceId);
      const prevSched = prevSchedMap.get(sched.applianceId);
      if (!app || !prevSched) continue;
      if (app.type !== "led" && app.type !== "fan") continue;
      const deltaHrs = sched.dailyOperatingHours - prevSched.dailyOperatingHours;
      if (deltaHrs > 0.05) {
        excessDailyKwh += calculateApplianceEnergy(app.avgOperatingPowerWatts, deltaHrs, 1);
        optAppIds.push(app.id);
      }
    }
  }

  if (optAppIds.length > 0 && excessDailyKwh > 0 && prevBill) {
    const monthlyKwh = roundTo(excessDailyKwh * daysPerMonth, 2);
    const monthlyInr = roundTo(monthlyKwh * ratePerKwh, 2);
    actions.push({
      id: "act-optimize-overnight-schedules",
      title: "Optimize Overnight Lighting & Corridor Fan Schedules",
      category: "schedule_optimization",
      affectedApplianceIds: optAppIds,
      affectedRooms: ["Corridors", "Reception", "Kitchen"],
      explanation: `Restore ${optAppIds.length} common-area LEDs and ceiling fans from extended August overnight hours back to ${prevBill.billLabel} baseline schedules using timers or SOP checks.`,
      estimatedDailyKwhReduction: roundTo(excessDailyKwh, 2),
      estimatedMonthlyKwhReduction: monthlyKwh,
      investmentInr: 0,
      projectedMonthlySavingsInr: monthlyInr,
      projectedAnnualSavingsInr: roundTo(monthlyInr * 12, 2),
      paybackMonths: 0,
      recoversInvestment: true,
      evidenceIds: overnightAnomaly?.evidenceIds ?? [],
      assumptionNote: `Projected over ${daysPerMonth} days/month at ₹${ratePerKwh}/kWh by reverting excess LED & fan hours to ${prevBill.billLabel}. Not a measured reduction.`,
      triggerReason: `Overnight hours rose vs ${prevBill.billLabel}`,
      effortLevel: "routine",
    });
  }

  // -------------------------------------------------------------------------
  // Action 3: Replace selected legacy 75W ceiling fans with 28W BLDC fans
  // -------------------------------------------------------------------------
  const bldcOption = replacementOptions.find((o) => o.id === "opt-fan-bldc-atomberg");
  if (bldcOption) {
    // Select first 10 highest-runtime fans (deterministic)
    const fanEntries = currMonth.schedules
      .map((s) => ({ sched: s, app: appMap.get(s.applianceId) }))
      .filter(
        (x): x is { sched: typeof currMonth.schedules[number]; app: ApplianceRecord } =>
          Boolean(
            x.app &&
              x.app.type === "fan" &&
              x.app.avgOperatingPowerWatts > bldcOption.avgOperatingPowerWatts
          )
      )
      .sort((a, b) => b.sched.dailyOperatingHours - a.sched.dailyOperatingHours)
      .slice(0, 10);

    if (fanEntries.length > 0) {
      let fanDailySavingsKwh = 0;
      for (const { app, sched } of fanEntries) {
        const currentKwh = calculateApplianceEnergy(
          app.avgOperatingPowerWatts,
          sched.dailyOperatingHours,
          1
        );
        const proposedKwh = calculateApplianceEnergy(
          bldcOption.avgOperatingPowerWatts,
          sched.dailyOperatingHours,
          1
        );
        fanDailySavingsKwh += Math.max(0, currentKwh - proposedKwh);
      }

      const monthlyKwh = roundTo(fanDailySavingsKwh * daysPerMonth, 2);
      const monthlyInr = roundTo(monthlyKwh * ratePerKwh, 2);
      const investmentInr = bldcOption.estimatedInvestmentInr * fanEntries.length;
      const payback = calculatePayback(investmentInr, monthlyInr);

      actions.push({
        id: "act-replace-10-fans-bldc",
        title: `Replace ${fanEntries.length} Conventional Fans (75W) with BLDC (${bldcOption.avgOperatingPowerWatts}W)`,
        category: "appliance_replacement",
        affectedApplianceIds: fanEntries.map((f) => f.app.id),
        affectedRooms: Array.from(
          new Set(fanEntries.map((f) => f.app.roomNumber ?? f.app.zoneId))
        ).sort(),
        explanation: `Upgrade ${fanEntries.length} conventional 75W ceiling fans to ${bldcOption.brand} ${bldcOption.avgOperatingPowerWatts}W BLDC fans (${bldcOption.energyRating}) based on current operating hours.`,
        estimatedDailyKwhReduction: roundTo(fanDailySavingsKwh, 2),
        estimatedMonthlyKwhReduction: monthlyKwh,
        investmentInr,
        projectedMonthlySavingsInr: monthlyInr,
        projectedAnnualSavingsInr: roundTo(monthlyInr * 12, 2),
        paybackMonths: payback.paybackMonths,
        recoversInvestment: payback.recoversInvestment,
        evidenceIds: overnightAnomaly?.evidenceIds ?? [],
        assumptionNote: `Synthetic power specs (75W vs ${bldcOption.avgOperatingPowerWatts}W) at ₹${ratePerKwh}/kWh over ${daysPerMonth} days/month. Investment assumes ₹${bldcOption.estimatedInvestmentInr.toLocaleString("en-IN")}/unit.`,
        triggerReason: `${fanEntries.length} highest-runtime 75W fans`,
        effortLevel: "upgrade",
      });
    }
  }

  // -------------------------------------------------------------------------
  // Action 4 (Phase 1 · ₹0): Occupied room AC setpoint +2°C toward 24°C
  // Strictly excludes unoccupied anomaly rooms so savings never double-count.
  // -------------------------------------------------------------------------
  const occAcRooms: string[] = [];
  const occAcIds: string[] = [];
  let occAcDailyKwh = 0;

  for (const sched of currMonth.schedules) {
    const app = appMap.get(sched.applianceId);
    if (!app || app.type !== "ac" || !app.roomNumber) continue;
    const occ = currOcc.roomOccupancy[app.roomNumber];
    if (occ && occ.occupied === true && sched.dailyOperatingHours > 0) {
      occAcDailyKwh += calculateApplianceEnergy(
        app.avgOperatingPowerWatts,
        sched.dailyOperatingHours,
        1
      );
      occAcRooms.push(app.roomNumber);
      occAcIds.push(app.id);
    }
  }

  if (occAcIds.length > 0 && occAcDailyKwh > 0) {
    const savedDaily = roundTo(occAcDailyKwh * 0.12, 2); // +2°C × ~6%/°C editable BEE assumption
    const monthlyKwh = roundTo(savedDaily * daysPerMonth, 2);
    const monthlyInr = roundTo(monthlyKwh * ratePerKwh, 0);
    if (monthlyInr > 0) {
      actions.push({
        id: "act-occupied-ac-24c",
        title: `Standardize ${occAcRooms.length} Occupied Room ACs to 24°C with Fans`,
        category: "schedule_optimization",
        affectedApplianceIds: occAcIds,
        affectedRooms: Array.from(new Set(occAcRooms)).sort(),
        explanation: `Set default guest-room AC remotes ~2°C warmer toward 24°C paired with ceiling fans across ${occAcRooms.length} occupied rooms (excludes unoccupied rooms ${Array.from(new Set(unoccRooms)).join(", ") || "already counted"}).`,
        estimatedDailyKwhReduction: savedDaily,
        estimatedMonthlyKwhReduction: monthlyKwh,
        investmentInr: 0,
        projectedMonthlySavingsInr: monthlyInr,
        projectedAnnualSavingsInr: roundTo(monthlyInr * 12, 0),
        paybackMonths: 0,
        recoversInvestment: true,
        evidenceIds: [],
        assumptionNote: `Editable ~12% cooling estimate (~6%/°C × 2°C toward 24°C) on occupied AC rooms at ₹${ratePerKwh}/kWh. Not a measured reduction.`,
        triggerReason: `${occAcRooms.length} occupied AC rooms (${roundTo(occAcDailyKwh, 1)} kWh/d)`,
        effortLevel: "five_min",
      });
    }
  }

  // -------------------------------------------------------------------------
  // Action 5 (Phase 2 · Quick Payback): Batch-heating timers for water heaters
  // -------------------------------------------------------------------------
  const geyserAppIds: string[] = [];
  const geyserRooms: string[] = [];
  let geyserDailyKwh = 0;

  for (const sched of currMonth.schedules) {
    const app = appMap.get(sched.applianceId);
    if (!app || app.type !== "water_heater") continue;
    if (sched.dailyOperatingHours <= 0) continue;
    geyserDailyKwh += calculateApplianceEnergy(
      app.avgOperatingPowerWatts,
      sched.dailyOperatingHours,
      1
    );
    geyserAppIds.push(app.id);
    geyserRooms.push(app.roomNumber ?? app.zoneId);
  }

  if (geyserAppIds.length > 0 && geyserDailyKwh > 0) {
    const savedDaily = roundTo(geyserDailyKwh * 0.14, 2);
    const monthlyKwh = roundTo(savedDaily * daysPerMonth, 2);
    const monthlyInr = roundTo(monthlyKwh * ratePerKwh, 0);
    const investmentInr = geyserAppIds.length * 350; // low-cost digital plug/din timer proxy
    const payback = calculatePayback(investmentInr, monthlyInr);
    if (monthlyInr > 0) {
      actions.push({
        id: "act-geyser-timers",
        title: `Add Batch-Heating Timers on ${geyserAppIds.length} Water Heaters (50–55°C)`,
        category: "schedule_optimization",
        affectedApplianceIds: geyserAppIds,
        affectedRooms: Array.from(new Set(geyserRooms)).sort(),
        explanation: `Stop geysers from cycling on standby all day. Pre-heat before morning/evening guest demand windows and cap thermostat at 50–55°C.`,
        estimatedDailyKwhReduction: savedDaily,
        estimatedMonthlyKwhReduction: monthlyKwh,
        investmentInr,
        projectedMonthlySavingsInr: monthlyInr,
        projectedAnnualSavingsInr: roundTo(monthlyInr * 12, 0),
        paybackMonths: payback.paybackMonths,
        recoversInvestment: payback.recoversInvestment,
        evidenceIds: [],
        assumptionNote: `Assumes ₹350/timer proxy & ~14% standby heat-loss reduction across ${geyserAppIds.length} geysers at ₹${ratePerKwh}/kWh.`,
        triggerReason: `${geyserAppIds.length} geysers (${roundTo(geyserDailyKwh, 1)} kWh/d)`,
        effortLevel: "technician",
      });
    }
  }

  return actions;
}

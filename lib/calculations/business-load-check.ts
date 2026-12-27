import type { ConservationAction, QuestionnaireAnswers, UserEnteredAppliance } from "@/types";
import { roundTo } from "./normalization";

export interface EstimatedDefaults {
  watts: number;
  dailyHours: number;
  categoryLabel: string;
}

const KEYWORD_DEFAULTS: Array<{
  pattern: RegExp;
  watts: number;
  dailyHours: number;
  categoryLabel: string;
}> = [
  {
    pattern: /\b(ac|air\s*cond|split|window\s*ac|hvac|chiller)\b/i,
    watts: 1200,
    dailyHours: 6,
    categoryLabel: "Cooling",
  },
  {
    pattern: /\b(geyser|water\s*heater|boiler)\b/i,
    watts: 2000,
    dailyHours: 0.75,
    categoryLabel: "Water Heating",
  },
  {
    pattern: /\b(air\s*cooler|desert\s*cooler|swamp\s*cooler|cooler)\b/i,
    watts: 200,
    dailyHours: 8,
    categoryLabel: "Cooling",
  },
  {
    pattern: /\b(freezer|deep\s*freeze|cold\s*room|visicooler)\b/i,
    watts: 300,
    dailyHours: 24,
    categoryLabel: "Commercial Refrigeration",
  },
  {
    pattern: /\b(fridge|refrigerator)\b/i,
    watts: 160,
    dailyHours: 24,
    categoryLabel: "Refrigeration",
  },
  {
    pattern: /\b(espresso|coffee|induction|oven|microwave|kettle|toaster|grill|fryer|heater)\b/i,
    watts: 1500,
    dailyHours: 1.5,
    categoryLabel: "Heating / Kitchen",
  },
  {
    pattern: /\b(pump|motor|borewell|compressor|lift|elevator)\b/i,
    watts: 750,
    dailyHours: 1.5,
    categoryLabel: "Motors & Pumps",
  },
  {
    pattern: /\b(washing|washer|dishwasher)\b/i,
    watts: 500,
    dailyHours: 1,
    categoryLabel: "Laundry / Cleaning",
  },
  {
    pattern: /\b(dryer)\b/i,
    watts: 1800,
    dailyHours: 1,
    categoryLabel: "Drying",
  },
  {
    pattern: /\b(fan|exhaust)\b/i,
    watts: 75,
    dailyHours: 10,
    categoryLabel: "Fans",
  },
  {
    pattern: /\b(led|light|bulb|tube|lamp|sign|signboard|neon)\b/i,
    watts: 20,
    dailyHours: 8,
    categoryLabel: "Lighting",
  },
  {
    pattern: /\b(gaming\s*(pc|pcs|rig|rigs|computer|computers|setup)|gpu|workstation)\b/i,
    watts: 400,
    dailyHours: 6,
    categoryLabel: "Gaming & High-Power IT",
  },
  {
    pattern: /\b(tv|television|monitor|pc|pcs|computer|computers|desktop|pos|server|printer|router)\b/i,
    watts: 120,
    dailyHours: 6,
    categoryLabel: "Electronics & IT",
  },
  {
    pattern: /\b(ev|charger|charging)\b/i,
    watts: 3300,
    dailyHours: 2,
    categoryLabel: "EV Charging",
  },
];

/**
 * Infers realistic average operating watts & typical daily runtime when the user
 * enters a free-form appliance name without knowing its exact wattage.
 */
export function estimateEquipmentDefaults(name: string): EstimatedDefaults {
  for (const entry of KEYWORD_DEFAULTS) {
    if (entry.pattern.test(name)) {
      return {
        watts: entry.watts,
        dailyHours: entry.dailyHours,
        categoryLabel: entry.categoryLabel,
      };
    }
  }
  return {
    watts: 200,
    dailyHours: 6,
    categoryLabel: "General Equipment",
  };
}

export interface CheckedApplianceItem {
  id: string;
  name: string;
  quantity: number;
  wattsPerUnit: number;
  wattsSource: "user" | "estimated";
  dailyHours: number;
  hoursSource: "user" | "estimated";
  categoryLabel: string;
  totalConnectedWatts: number;
  dailyKwh: number;
  monthlyKwh: number;
  monthlyCostInr: number;
  shareOfBillPct: number;
}

export interface BusinessLoadCheckResult {
  unitCount: number;
  items: CheckedApplianceItem[];
  totalConnectedWatts: number;
  modeledDailyKwh: number;
  modeledContinuousWatts: number;
  actualBilledDailyKwh: number;
  actualBillContinuousWatts: number;
  perUnitModeledDailyKwh: number;
  perUnitModeledWattsAvg: number;
  perUnitConnectedWatts: number;
  perUnitActualDailyKwh: number;
  perUnitActualWattsAvg: number;
  unexplainedDailyKwh: number;
  unexplainedContinuousWatts: number;
  explainedPct: number;
  status: "aligned" | "under_explained" | "over_estimated" | "no_appliances";
  checkSummary: string;
}

export function extractEquipmentFromQuestionnaire(
  answers?: QuestionnaireAnswers | null
): UserEnteredAppliance[] {
  if (!answers || answers.skipped) return [];
  const list: UserEnteredAppliance[] = [];
  const seenNames = new Set<string>();

  for (const item of answers.enteredAppliances ?? []) {
    const key = item.name.trim().toLowerCase();
    if (!key) continue;
    seenNames.add(key);
    list.push(item);
  }

  for (let i = 0; i < (answers.equipmentItems ?? []).length; i++) {
    const eq = answers.equipmentItems![i];
    const key = eq.name.trim().toLowerCase();
    if (!key || seenNames.has(key)) continue;
    seenNames.add(key);
    list.push({
      id: `eq-item-${i + 1}`,
      name: eq.name.trim(),
      quantity: Math.max(1, Math.round(eq.count ?? 1)),
      dailyHours: eq.currentDailyHours,
    });
  }

  const desc = answers.situationDescription?.trim() ?? "";
  if (desc) {
    const nonEquipmentWords = new Set([
      "day", "days", "d", "hr", "hrs", "hour", "hours", "h",
      "min", "mins", "minute", "minutes", "week", "weeks",
      "month", "months", "year", "years", "yr", "yrs",
      "rs", "inr", "rupee", "rupees", "k", "lakh", "lakhs",
      "kwh", "kw", "kva", "w", "watt", "watts", "unit", "units",
      "room", "rooms", "flat", "flats", "floor", "floors", "shop", "shops",
      "person", "people", "guest", "guests", "staff", "bed", "beds", "table", "tables",
      "am", "pm", "percent", "pct",
    ]);
    const stopNextWords = new Set([
      "and", "or", "for", "with", "from", "to", "in", "on", "at", "per",
      "running", "used", "using", "last", "this", "daily", "every", "all",
    ]);
    const mentionRegex = /\b(\d{1,4})\s+([a-zA-Z][a-zA-Z0-9-]*(?:\s+[a-zA-Z][a-zA-Z0-9-]*){0,2})/g;
    let m: RegExpExecArray | null;
    let idx = 0;
    while ((m = mentionRegex.exec(desc)) !== null) {
      const qty = Number.parseInt(m[1], 10);
      const words = m[2].trim().split(/\s+/);
      const kept: string[] = [];
      for (const w of words) {
        const lw = w.toLowerCase();
        if (stopNextWords.has(lw) || nonEquipmentWords.has(lw)) break;
        kept.push(w);
      }
      if (kept.length === 0) continue;
      const rawName = kept.join(" ");
      const key = rawName.toLowerCase();
      if (!Number.isFinite(qty) || qty < 1 || seenNames.has(key)) continue;
      seenNames.add(key);
      idx += 1;
      list.push({
        id: `desc-eq-${idx}`,
        name: rawName,
        quantity: Math.min(1000, qty),
      });
    }
  }

  return list;
}

export function checkBusinessLoadAgainstBill(params: {
  enteredAppliances: UserEnteredAppliance[];
  unitCount?: number;
  actualBilledDailyKwh: number;
  ratePerKwh: number;
  daysPerMonth?: number;
}): BusinessLoadCheckResult {
  const {
    enteredAppliances,
    actualBilledDailyKwh,
    ratePerKwh,
    daysPerMonth = 30,
  } = params;

  const unitCount = Math.max(1, params.unitCount && params.unitCount > 0 ? Math.round(params.unitCount) : 1);
  const actualDaily = Math.max(0, actualBilledDailyKwh);
  const actualContinuousWatts = roundTo((actualDaily * 1000) / 24, 0);

  if (enteredAppliances.length === 0) {
    return {
      unitCount,
      items: [],
      totalConnectedWatts: 0,
      modeledDailyKwh: 0,
      modeledContinuousWatts: 0,
      actualBilledDailyKwh: roundTo(actualDaily, 2),
      actualBillContinuousWatts: actualContinuousWatts,
      perUnitModeledDailyKwh: 0,
      perUnitModeledWattsAvg: 0,
      perUnitConnectedWatts: 0,
      perUnitActualDailyKwh: roundTo(actualDaily / unitCount, 2),
      perUnitActualWattsAvg: roundTo(actualContinuousWatts / unitCount, 0),
      unexplainedDailyKwh: roundTo(actualDaily, 2),
      unexplainedContinuousWatts: actualContinuousWatts,
      explainedPct: 0,
      status: "no_appliances",
      checkSummary:
        unitCount > 1
          ? `Your bill averages ${roundTo(actualDaily / unitCount, 2)} kWh/day (~${roundTo(actualContinuousWatts / unitCount, 0)} W continuous) per unit across ${unitCount} flats/units. Enter appliances to check what is driving it.`
          : `Your bill averages ${roundTo(actualDaily, 2)} kWh/day (~${actualContinuousWatts} W continuous). Enter your appliances to check what is driving it.`,
    };
  }

  let totalConnectedWatts = 0;
  let modeledDailyKwh = 0;

  const items: CheckedApplianceItem[] = enteredAppliances.map((entry) => {
    const defaults = estimateEquipmentDefaults(entry.name);
    const wattsPerUnit =
      entry.watts !== undefined && entry.watts > 0 ? entry.watts : defaults.watts;
    const dailyHours =
      entry.dailyHours !== undefined && entry.dailyHours >= 0
        ? Math.min(24, entry.dailyHours)
        : defaults.dailyHours;

    const connected = roundTo(wattsPerUnit * entry.quantity, 0);
    const dailyKwh = roundTo((connected * dailyHours) / 1000, 2);
    const monthlyKwh = roundTo(dailyKwh * daysPerMonth, 1);
    const monthlyCostInr = roundTo(monthlyKwh * ratePerKwh, 0);

    totalConnectedWatts += connected;
    modeledDailyKwh += dailyKwh;

    return {
      id: entry.id,
      name: entry.name.trim(),
      quantity: entry.quantity,
      wattsPerUnit,
      wattsSource: entry.watts !== undefined && entry.watts > 0 ? "user" : "estimated",
      dailyHours,
      hoursSource: entry.dailyHours !== undefined ? "user" : "estimated",
      categoryLabel: defaults.categoryLabel,
      totalConnectedWatts: connected,
      dailyKwh,
      monthlyKwh,
      monthlyCostInr,
      shareOfBillPct: actualDaily > 0 ? roundTo((dailyKwh / actualDaily) * 100, 1) : 0,
    };
  });

  const modeledRounded = roundTo(modeledDailyKwh, 2);
  const modeledContinuousWatts = roundTo((modeledRounded * 1000) / 24, 0);
  const unexplainedDailyKwh = roundTo(actualDaily - modeledRounded, 2);
  const unexplainedContinuousWatts = roundTo((unexplainedDailyKwh * 1000) / 24, 0);
  const explainedPct =
    actualDaily > 0 ? roundTo((modeledRounded / actualDaily) * 100, 0) : 0;

  let status: BusinessLoadCheckResult["status"] = "aligned";
  let checkSummary = `Entered appliances explain ~${explainedPct}% (${modeledRounded} vs ${roundTo(actualDaily, 2)} kWh/day) of your bill.`;

  if (actualDaily > 0 && unexplainedDailyKwh > Math.max(2, actualDaily * 0.12)) {
    status = "under_explained";
    checkSummary = `Entered appliances explain ${explainedPct}% (${modeledRounded} kWh/day). ${unexplainedDailyKwh} kWh/day (~${unexplainedContinuousWatts} W continuous) is unexplained — check unlisted loads, longer hours, or overnight standby.`;
  } else if (actualDaily > 0 && unexplainedDailyKwh < -Math.max(2, actualDaily * 0.12)) {
    status = "over_estimated";
    checkSummary =
      explainedPct >= 150
        ? `Reported equipment projects ${modeledRounded} kWh/day (~${explainedPct}% of your billed ${roundTo(actualDaily, 2)} kWh/day) — they cannot all be running at full load for those hours on this bill, or some units are on a separate meter / estimated bill.`
        : `Entered appliances project ${modeledRounded} kWh/day (${explainedPct}% of actual ${roundTo(actualDaily, 2)} kWh/day) — actual duty cycles or daily hours are likely lower.`;
  }

  return {
    unitCount,
    items: [...items].sort((a, b) => b.dailyKwh - a.dailyKwh),
    totalConnectedWatts: roundTo(totalConnectedWatts, 0),
    modeledDailyKwh: modeledRounded,
    modeledContinuousWatts,
    actualBilledDailyKwh: roundTo(actualDaily, 2),
    actualBillContinuousWatts: actualContinuousWatts,
    perUnitModeledDailyKwh: roundTo(modeledRounded / unitCount, 2),
    perUnitModeledWattsAvg: roundTo(modeledContinuousWatts / unitCount, 0),
    perUnitConnectedWatts: roundTo(totalConnectedWatts / unitCount, 0),
    perUnitActualDailyKwh: roundTo(actualDaily / unitCount, 2),
    perUnitActualWattsAvg: roundTo(actualContinuousWatts / unitCount, 0),
    unexplainedDailyKwh,
    unexplainedContinuousWatts,
    explainedPct,
    status,
    checkSummary,
  };
}

/**
 * Derives tailored, editable Savings Plan actions directly from the user's
 * entered appliances and unexplained bill gap.
 */
export function buildEnteredApplianceActions(params: {
  loadCheck: BusinessLoadCheckResult;
  ratePerKwh: number;
  daysPerMonth?: number;
}): ConservationAction[] {
  const { loadCheck, ratePerKwh, daysPerMonth = 30 } = params;
  if (loadCheck.items.length === 0) return [];

  const actions: ConservationAction[] = [];

  // 1. Top non-refrigeration heavy load runtime trim (15% runtime reduction)
  const adjustableTop = loadCheck.items.find(
    (item) =>
      !/(fridge|refrigerator|freezer|cooler|visicooler)/i.test(item.name) &&
      item.dailyKwh >= 1
  );
  if (adjustableTop) {
    const savedDaily = roundTo(adjustableTop.dailyKwh * 0.15, 2);
    const savedMonthly = roundTo(savedDaily * daysPerMonth, 1);
    const savedInr = roundTo(savedMonthly * ratePerKwh, 0);
    if (savedInr > 0) {
      actions.push({
        id: `entered-trim-${adjustableTop.id}`,
        title: `Trim Daily Runtime on ${adjustableTop.quantity}× ${adjustableTop.name} by 15%`,
        category: "schedule_optimization",
        affectedApplianceIds: [adjustableTop.id],
        affectedRooms: [],
        explanation: `${adjustableTop.quantity}× ${adjustableTop.name} (${adjustableTop.totalConnectedWatts.toLocaleString("en-IN")} W connected, ${adjustableTop.dailyHours} hrs/d) is your largest adjustable load at ${adjustableTop.dailyKwh} kWh/day.`,
        estimatedDailyKwhReduction: savedDaily,
        estimatedMonthlyKwhReduction: savedMonthly,
        investmentInr: 0,
        projectedMonthlySavingsInr: savedInr,
        projectedAnnualSavingsInr: roundTo(savedInr * 12, 0),
        paybackMonths: 0,
        recoversInvestment: true,
        evidenceIds: [],
        assumptionNote: `15% runtime/duty reduction on ${adjustableTop.dailyKwh} kWh/day at ₹${ratePerKwh}/kWh.`,
      });
    }
  }

  // 2. Unexplained load gap check if under-explained
  if (loadCheck.status === "under_explained" && loadCheck.unexplainedDailyKwh >= 2) {
    const recoverableDaily = roundTo(loadCheck.unexplainedDailyKwh * 0.4, 2);
    const recoverableMonthly = roundTo(recoverableDaily * daysPerMonth, 1);
    const savedInr = roundTo(recoverableMonthly * ratePerKwh, 0);
    actions.push({
      id: "entered-investigate-unexplained-watts",
      title: `Audit ~${loadCheck.unexplainedContinuousWatts} W Continuous Unexplained Load (${loadCheck.unexplainedDailyKwh} kWh/day)`,
      category: "schedule_shutdown",
      affectedApplianceIds: [],
      affectedRooms: [],
      explanation: `Your entered appliances leave ${loadCheck.unexplainedDailyKwh} kWh/day unaccounted for. Check water pumps, geyser thermostats, overnight lighting, or shared common-area circuits.`,
      estimatedDailyKwhReduction: recoverableDaily,
      estimatedMonthlyKwhReduction: recoverableMonthly,
      investmentInr: 0,
      projectedMonthlySavingsInr: savedInr,
      projectedAnnualSavingsInr: roundTo(savedInr * 12, 0),
      paybackMonths: 0,
      recoversInvestment: true,
      evidenceIds: [],
      assumptionNote: `Assumes ~40% of the ${loadCheck.unexplainedDailyKwh} kWh/day unexplained load can be shut off after hours.`,
    });
  }

  return actions;
}

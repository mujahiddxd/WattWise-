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
      "as", "well", "too", "also", "added", "add", "more", "extra", "new",
    ]);
    const wordNumbers: Record<string, number> = {
      one: 1, two: 2, three: 3, four: 4, five: 5,
      six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
      couple: 2,
    };
    const mentionRegex = /\b(\d{1,4}|one|two|three|four|five|six|seven|eight|nine|ten|couple)\s+([a-zA-Z][a-zA-Z0-9-]*(?:\s+[a-zA-Z][a-zA-Z0-9-]*){0,2})/gi;
    let m: RegExpExecArray | null;
    let idx = 0;
    while ((m = mentionRegex.exec(desc)) !== null) {
      const qtyToken = m[1].toLowerCase();
      const qty = wordNumbers[qtyToken] ?? Number.parseInt(qtyToken, 10);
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
 * Derives tailored, bill-capped, appliance-specific Savings Plan actions directly
 * from the user's entered appliances and unexplained bill gap.
 * - Caps modeled load proportionally to the actual bill so savings never exceed reality.
 * - Never tells users to "turn off" refrigeration/freezers.
 * - Ranks ₹0 quick wins first, then fast-payback actions (max 6 unique cards).
 */
export function buildEnteredApplianceActions(params: {
  loadCheck: BusinessLoadCheckResult;
  ratePerKwh: number;
  daysPerMonth?: number;
}): ConservationAction[] {
  const { loadCheck, ratePerKwh, daysPerMonth = 30 } = params;
  if (loadCheck.items.length === 0) return [];

  const actions: ConservationAction[] = [];

  // Bill-aware cap: never estimate savings off an impossible over-estimated load
  const capScale =
    loadCheck.actualBilledDailyKwh > 0 &&
    loadCheck.modeledDailyKwh > loadCheck.actualBilledDailyKwh
      ? loadCheck.actualBilledDailyKwh / loadCheck.modeledDailyKwh
      : 1;
  const wasCapped = capScale < 0.99;
  const capSuffix = wasCapped
    ? ` Capped proportionally to your actual ${loadCheck.actualBilledDailyKwh} kWh/day bill.`
    : "";

  const pushAction = (a: ConservationAction) => {
    if (a.projectedMonthlySavingsInr > 0 && !actions.some((x) => x.id === a.id)) {
      actions.push(a);
    }
  };

  for (const item of loadCheck.items) {
    const nameLower = item.name.toLowerCase();
    const effDailyKwh = roundTo(item.dailyKwh * capScale, 2);
    const triggerLabel = `${item.quantity}× ${item.name} (${effDailyKwh} kWh/d est.)`;

    // 1. Air Conditioners: 24°C setpoint + fan synergy (₹0)
    if (/\b(ac|air\s*cond|split|window\s*ac|hvac|chiller)\b/i.test(nameLower) && effDailyKwh >= 1) {
      const savedDaily = roundTo(effDailyKwh * 0.12, 2);
      const savedMonthly = roundTo(savedDaily * daysPerMonth, 1);
      const savedInr = roundTo(savedMonthly * ratePerKwh, 0);
      pushAction({
        id: `entered-trim-${item.id}`,
        title: `Set ${item.quantity}× ${item.name} to 24°C with Ceiling Fans`,
        category: "schedule_optimization",
        affectedApplianceIds: [item.id],
        affectedRooms: [],
        explanation: `Running ${item.quantity}× ${item.name} ~2°C warmer alongside fans cuts compressor duty cycles without sacrificing comfort.`,
        estimatedDailyKwhReduction: savedDaily,
        estimatedMonthlyKwhReduction: savedMonthly,
        investmentInr: 0,
        projectedMonthlySavingsInr: savedInr,
        projectedAnnualSavingsInr: roundTo(savedInr * 12, 0),
        paybackMonths: 0,
        recoversInvestment: true,
        evidenceIds: [],
        assumptionNote: `Editable ~12% cooling estimate (~6%/°C × 2°C toward 24°C) at ₹${ratePerKwh}/kWh.${capSuffix}`,
        triggerReason: triggerLabel,
        effortLevel: "five_min",
      });
      continue;
    }

    // 2. Refrigeration / Freezers: maintenance check ONLY (never "shut down")
    if (/(fridge|refrigerator|freezer|cooler|visicooler)/i.test(nameLower) && effDailyKwh >= 0.8) {
      const savedDaily = roundTo(effDailyKwh * 0.06, 2);
      const savedMonthly = roundTo(savedDaily * daysPerMonth, 1);
      const savedInr = roundTo(savedMonthly * ratePerKwh, 0);
      pushAction({
        id: `entered-fridge-maint-${item.id}`,
        title: `Clean Coils & Check Door Seals on ${item.quantity}× ${item.name}`,
        category: "schedule_optimization",
        affectedApplianceIds: [item.id],
        affectedRooms: [],
        explanation: `Dusty rear coils, worn rubber gaskets, or tight wall clearance keep compressors running longer. Leave units powered on and maintain 5–6 cm airflow gap.`,
        estimatedDailyKwhReduction: savedDaily,
        estimatedMonthlyKwhReduction: savedMonthly,
        investmentInr: 0,
        projectedMonthlySavingsInr: savedInr,
        projectedAnnualSavingsInr: roundTo(savedInr * 12, 0),
        paybackMonths: 0,
        recoversInvestment: true,
        evidenceIds: [],
        assumptionNote: `Conservative ~6% compressor relief estimate at ₹${ratePerKwh}/kWh.${capSuffix}`,
        triggerReason: triggerLabel,
        effortLevel: "routine",
      });
      continue;
    }

    // 3. Water Heaters / Geysers: timer + 50-55°C thermostat
    if (/(geyser|water\s*heater|boiler)/i.test(nameLower) && effDailyKwh >= 0.5) {
      const savedDaily = roundTo(effDailyKwh * 0.14, 2);
      const savedMonthly = roundTo(savedDaily * daysPerMonth, 1);
      const savedInr = roundTo(savedMonthly * ratePerKwh, 0);
      pushAction({
        id: `entered-geyser-timer-${item.id}`,
        title: `Batch-Heat ${item.quantity}× ${item.name} & Lower Thermostat to 50–55°C`,
        category: "schedule_optimization",
        affectedApplianceIds: [item.id],
        affectedRooms: [],
        explanation: `Avoid leaving geysers on standby all day. Switch on 20–30 minutes before peak bath/kitchen windows and lower thermostat slightly to cut heat-loss cycles.`,
        estimatedDailyKwhReduction: savedDaily,
        estimatedMonthlyKwhReduction: savedMonthly,
        investmentInr: 0,
        projectedMonthlySavingsInr: savedInr,
        projectedAnnualSavingsInr: roundTo(savedInr * 12, 0),
        paybackMonths: 0,
        recoversInvestment: true,
        evidenceIds: [],
        assumptionNote: `Estimated ~14% standby heat-loss reduction at ₹${ratePerKwh}/kWh.${capSuffix}`,
        triggerReason: triggerLabel,
        effortLevel: "five_min",
      });
      continue;
    }

    // 4. Conventional Ceiling Fans -> BLDC (28W) upgrade when runtime is meaningful
    if (/\bfan\b/i.test(nameLower) && item.wattsPerUnit >= 55 && item.dailyHours >= 6) {
      const bldcWatts = 28;
      const fanCount = Math.min(item.quantity, 10);
      const rawDeltaDaily = ((item.wattsPerUnit - bldcWatts) * fanCount * item.dailyHours) / 1000;
      const savedDaily = roundTo(rawDeltaDaily * capScale, 2);
      const savedMonthly = roundTo(savedDaily * daysPerMonth, 1);
      const savedInr = roundTo(savedMonthly * ratePerKwh, 0);
      const investmentInr = fanCount * 3200;
      const paybackMonths = savedInr > 0 ? roundTo(investmentInr / savedInr, 1) : null;
      pushAction({
        id: `entered-bldc-fans-${item.id}`,
        title: `Upgrade ${fanCount}× ${item.name} (${item.wattsPerUnit}W) to BLDC (28W)`,
        category: "appliance_replacement",
        affectedApplianceIds: [item.id],
        affectedRooms: [],
        explanation: `Replacing your highest-runtime conventional fans with 28W BLDC models cuts fan wattage by ~${Math.round(
          ((item.wattsPerUnit - bldcWatts) / item.wattsPerUnit) * 100
        )}% permanently.`,
        estimatedDailyKwhReduction: savedDaily,
        estimatedMonthlyKwhReduction: savedMonthly,
        investmentInr,
        projectedMonthlySavingsInr: savedInr,
        projectedAnnualSavingsInr: roundTo(savedInr * 12, 0),
        paybackMonths,
        recoversInvestment: paybackMonths !== null && paybackMonths <= 60,
        evidenceIds: [],
        assumptionNote: `Assumes ₹3,200/fan BLDC unit cost at ${item.dailyHours} hrs/d and ₹${ratePerKwh}/kWh.${capSuffix}`,
        triggerReason: triggerLabel,
        effortLevel: "upgrade",
      });
      continue;
    }

    // 5. Water Pumps / Motors / Washers / Dryers: shift off evening peak
    if (/(pump|motor|washing|washer|dryer|laundry|compressor)/i.test(nameLower) && effDailyKwh >= 0.8) {
      const savedDaily = roundTo(effDailyKwh * 0.08, 2);
      const savedMonthly = roundTo(savedDaily * daysPerMonth, 1);
      const savedInr = roundTo(savedMonthly * ratePerKwh, 0);
      pushAction({
        id: `entered-peak-shift-${item.id}`,
        title: `Stagger ${item.quantity}× ${item.name} Outside 18:00–22:00 Peak Hours`,
        category: "schedule_optimization",
        affectedApplianceIds: [item.id],
        affectedRooms: [],
        explanation: `Avoid running pumps, laundry, or motors alongside peak evening AC load. Run full batches in morning/afternoon slots to ease demand spikes and avoid unnecessary partial cycles.`,
        estimatedDailyKwhReduction: savedDaily,
        estimatedMonthlyKwhReduction: savedMonthly,
        investmentInr: 0,
        projectedMonthlySavingsInr: savedInr,
        projectedAnnualSavingsInr: roundTo(savedInr * 12, 0),
        paybackMonths: 0,
        recoversInvestment: true,
        evidenceIds: [],
        assumptionNote: `Conservative ~8% batching/idle-run reduction at ₹${ratePerKwh}/kWh.${capSuffix}`,
        triggerReason: triggerLabel,
        effortLevel: "routine",
      });
      continue;
    }

    // 6. Lighting: schedule / occupancy timer
    if (/(led|light|bulb|tube|lamp|signage|signboard)/i.test(nameLower) && effDailyKwh >= 0.5) {
      const savedDaily = roundTo(effDailyKwh * 0.15, 2);
      const savedMonthly = roundTo(savedDaily * daysPerMonth, 1);
      const savedInr = roundTo(savedMonthly * ratePerKwh, 0);
      pushAction({
        id: `entered-lighting-schedule-${item.id}`,
        title: `Add Off-Hours Shutoff / Timer for ${item.quantity}× ${item.name}`,
        category: "schedule_shutdown",
        affectedApplianceIds: [item.id],
        affectedRooms: [],
        explanation: `Keep safety lights on, but switch off decorative, passage, or signage lights during daylight and closed hours.`,
        estimatedDailyKwhReduction: savedDaily,
        estimatedMonthlyKwhReduction: savedMonthly,
        investmentInr: 0,
        projectedMonthlySavingsInr: savedInr,
        projectedAnnualSavingsInr: roundTo(savedInr * 12, 0),
        paybackMonths: 0,
        recoversInvestment: true,
        evidenceIds: [],
        assumptionNote: `Estimated ~15% lighting runtime trim at ₹${ratePerKwh}/kWh.${capSuffix}`,
        triggerReason: triggerLabel,
        effortLevel: "five_min",
      });
      continue;
    }

    // 7. Generic adjustable heavy load fallback (e.g., gaming PCs, ovens, coffee machines)
    if (effDailyKwh >= 1.5) {
      const savedDaily = roundTo(effDailyKwh * 0.12, 2);
      const savedMonthly = roundTo(savedDaily * daysPerMonth, 1);
      const savedInr = roundTo(savedMonthly * ratePerKwh, 0);
      pushAction({
        id: `entered-trim-${item.id}`,
        title: `Cut Idle Runtime on ${item.quantity}× ${item.name} (~12%)`,
        category: "schedule_optimization",
        affectedApplianceIds: [item.id],
        affectedRooms: [],
        explanation: `${item.quantity}× ${item.name} (${item.totalConnectedWatts.toLocaleString("en-IN")} W connected) is a major adjustable load. Enable sleep/standby timers or switch off idle units between shifts.`,
        estimatedDailyKwhReduction: savedDaily,
        estimatedMonthlyKwhReduction: savedMonthly,
        investmentInr: 0,
        projectedMonthlySavingsInr: savedInr,
        projectedAnnualSavingsInr: roundTo(savedInr * 12, 0),
        paybackMonths: 0,
        recoversInvestment: true,
        evidenceIds: [],
        assumptionNote: `Estimated ~12% idle-runtime reduction at ₹${ratePerKwh}/kWh.${capSuffix}`,
        triggerReason: triggerLabel,
        effortLevel: "routine",
      });
    }
  }

  // Unexplained load gap check if under-explained
  if (loadCheck.status === "under_explained" && loadCheck.unexplainedDailyKwh >= 2) {
    const recoverableDaily = roundTo(loadCheck.unexplainedDailyKwh * 0.4, 2);
    const recoverableMonthly = roundTo(recoverableDaily * daysPerMonth, 1);
    const savedInr = roundTo(recoverableMonthly * ratePerKwh, 0);
    pushAction({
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
      triggerReason: `${loadCheck.unexplainedDailyKwh} kWh/d unexplained gap`,
      effortLevel: "routine",
    });
  }

  // Prioritize ₹0 quick wins first, then highest monthly savings; cap at top 6 clean cards
  return actions
    .sort((a, b) => {
      if (a.investmentInr === 0 && b.investmentInr > 0) return -1;
      if (b.investmentInr === 0 && a.investmentInr > 0) return 1;
      return b.projectedMonthlySavingsInr - a.projectedMonthlySavingsInr;
    })
    .slice(0, 6);
}

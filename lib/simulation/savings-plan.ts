import type {
  AttributionResult,
  ConservationAction,
  NormalizedBillRecord,
  QuestionnaireAnswers,
} from "@/types";
import { roundTo } from "@/lib/calculations/normalization";
import { calculatePayback } from "@/lib/calculations/savings";
import { formatInr } from "@/lib/calculations/format";

export interface DraftPlanPhase {
  id: "phase_1_zero_cost" | "phase_2_quick_win" | "phase_3_capital";
  title: string;
  subtitle: string;
  actions: ConservationAction[];
}

export interface DraftSavingsPlanSummary {
  phases: DraftPlanPhase[];
  selectedActions: ConservationAction[];
  baselineMonthlyCostInr: number;
  targetBillInr: number;
  targetSavingsInr: number;
  totalInvestmentInr: number;
  projectedMonthlyKwhSavings: number;
  projectedMonthlySavingsInr: number;
  projectedAnnualSavingsInr: number;
  projectedPostPlanBillInr: number;
  projectedBillReductionPct: number;
  combinedPaybackMonths: number | null;
  goalProgressPct: number;
  goalMet: boolean;
}

/**
 * Generates editable, building-level Draft Savings Plan actions from uploaded
 * whole-building bills (including demand/meter fields) and questionnaire context.
 * Never fabricates hotel rooms; all projections are explicitly tagged as estimates.
 */
export function buildBuildingPlanActions(params: {
  dataSourceMode: "hotel_demo" | "uploaded_csv";
  normalizedBills: NormalizedBillRecord[];
  attribution: AttributionResult | null;
  questionnaireAnswers: QuestionnaireAnswers | null;
  ratePerKwh: number;
  beeSetpointPctPerDegree?: number;
  daysPerMonth?: number;
}): ConservationAction[] {
  const {
    dataSourceMode,
    normalizedBills,
    attribution,
    questionnaireAnswers,
    ratePerKwh,
    beeSetpointPctPerDegree = 6,
    daysPerMonth = 30,
  } = params;

  const latestBill = normalizedBills[normalizedBills.length - 1];
  if (!latestBill) return [];

  const actions: ConservationAction[] = [];
  const monthlyKwh = roundTo(latestBill.dailyKwh * daysPerMonth, 2);

  // 1. Peak Demand Penalty Check (from real-world bill fields)
  if (
    latestBill.sanctionedLoadKw !== undefined &&
    latestBill.maxDemandKw !== undefined &&
    latestBill.maxDemandKw > latestBill.sanctionedLoadKw
  ) {
    const excessKw = roundTo(latestBill.maxDemandKw - latestBill.sanctionedLoadKw, 2);
    const estPenaltySavingsInr = roundTo(
      Math.max(500, excessKw * 350),
      0
    );
    actions.push({
      id: "plan-cap-peak-demand",
      title: `Stagger Heavy Loads to Stay Below ${latestBill.sanctionedLoadKw} kW Sanctioned Load`,
      category: "schedule_optimization",
      affectedApplianceIds: [],
      affectedRooms: [],
      explanation: `Recorded max demand (${latestBill.maxDemandKw} kW) exceeded your sanctioned load (${latestBill.sanctionedLoadKw} kW) by ${excessKw} kW. Avoid running water heaters, compressors, and peak AC startups simultaneously.`,
      estimatedDailyKwhReduction: 0,
      estimatedMonthlyKwhReduction: 0,
      investmentInr: 0,
      projectedMonthlySavingsInr: estPenaltySavingsInr,
      projectedAnnualSavingsInr: roundTo(estPenaltySavingsInr * 12, 0),
      paybackMonths: 0,
      recoversInvestment: true,
      evidenceIds: attribution ? [attribution.exhibitIds.currentBill] : [],
      assumptionNote: `Estimated demand-charge avoidance (~₹350/excess kW/mo editable proxy). Verify exact penalty slab on your utility bill.`,
      triggerReason: `Demand ${latestBill.maxDemandKw} > ${latestBill.sanctionedLoadKw} kW limit`,
      effortLevel: "routine",
    });
  }

  // 2. AC Setpoint Optimization (if user reported 18–20°C or 21–22°C)
  const setpoint = questionnaireAnswers?.acSetpointRange;
  const acCount = questionnaireAnswers?.acCount;
  const hasAcs =
    setpoint !== "no_ac" &&
    (acCount === undefined || acCount > 0) &&
    (setpoint === "18_20" || setpoint === "21_22");

  if (hasAcs) {
    const deltaC = setpoint === "18_20" ? 4 : 2;
    const estCoolingShareKwh =
      acCount !== undefined && acCount > 0
        ? Math.min(monthlyKwh * 0.65, acCount * 1.2 * 6 * daysPerMonth)
        : monthlyKwh * 0.4;
    const pct = Math.min(30, deltaC * beeSetpointPctPerDegree);
    const savedMonthlyKwh = roundTo(estCoolingShareKwh * (pct / 100), 1);
    const savedMonthlyInr = roundTo(savedMonthlyKwh * ratePerKwh, 0);

    if (savedMonthlyInr > 0) {
      actions.push({
        id: "plan-raise-ac-setpoint-24c",
        title: `Raise AC Thermostat Setpoint by +${deltaC}°C Toward 24°C`,
        category: "schedule_optimization",
        affectedApplianceIds: [],
        affectedRooms: [],
        explanation: `You reported ACs running at ${setpoint === "18_20" ? "18–20°C" : "21–22°C"}${acCount ? ` across ${acCount} unit(s)` : ""}. Setting thermostats to 24°C with ceiling fans reduces compressor duty cycles.`,
        estimatedDailyKwhReduction: roundTo(savedMonthlyKwh / daysPerMonth, 2),
        estimatedMonthlyKwhReduction: savedMonthlyKwh,
        investmentInr: 0,
        projectedMonthlySavingsInr: savedMonthlyInr,
        projectedAnnualSavingsInr: roundTo(savedMonthlyInr * 12, 0),
        paybackMonths: 0,
        recoversInvestment: true,
        evidenceIds: attribution ? [attribution.exhibitIds.usageIncreaseImpact] : [],
        assumptionNote: `BEE ~${beeSetpointPctPerDegree}%/°C cooling assumption on estimated cooling load at ₹${ratePerKwh}/kWh. Editable projection.`,
        triggerReason: `Reported AC setpoint (${setpoint === "18_20" ? "18–20°C" : "21–22°C"})`,
        effortLevel: "five_min",
      });
    }
  }

  // 3. AC Servicing / Filter Cleaning (if user reported >6 months unserviced)
  if (
    questionnaireAnswers?.maintenanceStatus === "not_serviced_6m_plus" &&
    setpoint !== "no_ac" &&
    (acCount === undefined || acCount > 0)
  ) {
    const units = acCount && acCount > 0 ? acCount : 2;
    const estCoolingKwh = Math.min(monthlyKwh * 0.6, units * 1.2 * 6 * daysPerMonth);
    const savedMonthlyKwh = roundTo(estCoolingKwh * 0.06, 1);
    const savedMonthlyInr = roundTo(savedMonthlyKwh * ratePerKwh, 0);
    const invest = units * 600;
    const payback = calculatePayback(invest, savedMonthlyInr);

    if (savedMonthlyInr > 0) {
      actions.push({
        id: "plan-service-ac-filters",
        title: `Schedule Filter & Coil Servicing for ${units} AC Unit(s)`,
        category: "appliance_replacement",
        affectedApplianceIds: [],
        affectedRooms: [],
        explanation: `You noted equipment has not been serviced in >6 months. Dust-clogged evaporator coils and filters force longer compressor runtime.`,
        estimatedDailyKwhReduction: roundTo(savedMonthlyKwh / daysPerMonth, 2),
        estimatedMonthlyKwhReduction: savedMonthlyKwh,
        investmentInr: invest,
        projectedMonthlySavingsInr: savedMonthlyInr,
        projectedAnnualSavingsInr: roundTo(savedMonthlyInr * 12, 0),
        paybackMonths: payback.paybackMonths,
        recoversInvestment: payback.recoversInvestment,
        evidenceIds: attribution ? [attribution.exhibitIds.currentBill] : [],
        assumptionNote: `Assumes ₹600/unit service cost and ~6% cooling efficiency recovery at ₹${ratePerKwh}/kWh.`,
        triggerReason: "Not serviced in >6 months",
        effortLevel: "technician",
      });
    }
  }

  // 4. Tailored building-type & spike-aware operational checks (for non-demo CSV/OCR bills)
  if (dataSourceMode === "uploaded_csv") {
    const contextText = `${latestBill.tariffCategory ?? ""} ${questionnaireAnswers?.propertyType ?? ""} ${questionnaireAnswers?.businessTypeLabel ?? ""}`.toLowerCase();
    const isResidential = /\b(res|residential|home|house|flat|bhk|apartment)\b/.test(contextText);
    const isHostel = /\b(hostel|pg|dorm|institution)\b/.test(contextText);
    const isCafeOrShop = /\b(cafe|coffee|restaurant|bakery|retail|shop|store|salon|clinic)\b/.test(contextText);

    const trimPct =
      attribution && attribution.dailyKwhPctChange > 8
        ? Math.min(0.12, attribution.dailyKwhPctChange / 200)
        : 0.05;
    const savedMonthlyKwh = roundTo(monthlyKwh * trimPct, 1);
    const savedMonthlyInr = roundTo(savedMonthlyKwh * ratePerKwh, 0);

    if (savedMonthlyInr > 0) {
      let title = "Enforce Closing / Off-Hours Shutoff Checklist (5% Base-Load Trim)";
      let explanation = `Perform a 1-week closing walkthrough (signage, exhaust fans, back-office ACs, water dispensers) to cut standby/overnight draw by ~${roundTo(trimPct * 100, 0)}%.`;
      let effort: ConservationAction["effortLevel"] = "routine";
      let trigger = `${roundTo(monthlyKwh, 0)} kWh/mo uploaded bill`;

      if (isResidential) {
        title = "Night-Off Standby Strip & Geyser Routine (TV, Wi-Fi, Set-Top, Chargers)";
        explanation = `Switch off idle entertainment, charging stations, and water-heater standby overnight to trim home base-load by ~${roundTo(trimPct * 100, 0)}%.`;
        effort = "five_min";
        trigger = "Residential tariff / home bill";
      } else if (isHostel) {
        title = "Corridor Lighting Timer & Fixed Geyser Batch Schedule";
        explanation = `Set shared corridor/stairwell lighting timers and batch morning hot-water slots so unoccupied floors and geysers don't draw power all day (~${roundTo(trimPct * 100, 0)}% trim).`;
        trigger = "Hostel / PG shared-load profile";
      } else if (isCafeOrShop) {
        title = "Closing Shutoff Checklist (Signage, Exhaust, Display Coolers & Back-Office)";
        explanation = `Walk through shutters/closing shifts: turn off menu boards, exhaust hoods, AC, and unused counters; leave only cold storage running (~${roundTo(trimPct * 100, 0)}% trim).`;
        trigger = "Small commercial closing profile";
      }

      actions.push({
        id: "plan-closing-checklist-baseload",
        title,
        category: "schedule_shutdown",
        affectedApplianceIds: [],
        affectedRooms: [],
        explanation,
        estimatedDailyKwhReduction: roundTo(savedMonthlyKwh / daysPerMonth, 2),
        estimatedMonthlyKwhReduction: savedMonthlyKwh,
        investmentInr: 0,
        projectedMonthlySavingsInr: savedMonthlyInr,
        projectedAnnualSavingsInr: roundTo(savedMonthlyInr * 12, 0),
        paybackMonths: 0,
        recoversInvestment: true,
        evidenceIds: attribution ? [attribution.exhibitIds.usageIncreaseImpact] : [],
        assumptionNote: `Benchmark ~${roundTo(trimPct * 100, 0)}% operational trim on ${monthlyKwh} kWh/mo at ₹${ratePerKwh}/kWh.`,
        triggerReason: trigger,
        effortLevel: effort,
      });
    }

    // 5. Large daily-consumption jump (> +10%): targeted 1-week isolation audit
    if (attribution && attribution.dailyKwhPctChange >= 10 && attribution.usageIncreaseImpactInr > 0) {
      const recoverableKwh = roundTo(
        Math.max(0, (attribution.currentDailyKwh - attribution.previousDailyKwh) * daysPerMonth * 0.5),
        1
      );
      const recoverableInr = roundTo(recoverableKwh * ratePerKwh, 0);
      if (recoverableInr > 0) {
        actions.push({
          id: "plan-spike-isolation-audit",
          title: `1-Week Circuit Check for +${attribution.dailyKwhPctChange}% Daily Usage Spike`,
          category: "schedule_shutdown",
          affectedApplianceIds: [],
          affectedRooms: [],
          explanation: `Daily use jumped from ${attribution.previousDailyKwh} to ${attribution.currentDailyKwh} kWh/day. Log meter readings morning & night for 7 days to isolate whether cooling, pumps, or overnight loads drove the +${formatInr(attribution.usageIncreaseImpactInr)} rise.`,
          estimatedDailyKwhReduction: roundTo(recoverableKwh / daysPerMonth, 2),
          estimatedMonthlyKwhReduction: recoverableKwh,
          investmentInr: 0,
          projectedMonthlySavingsInr: recoverableInr,
          projectedAnnualSavingsInr: roundTo(recoverableInr * 12, 0),
          paybackMonths: 0,
          recoversInvestment: true,
          evidenceIds: [attribution.exhibitIds.usageIncreaseImpact],
          assumptionNote: `Assumes isolating half (~50%) of the newly added daily kWh jump. Not proof of an equipment fault.`,
          triggerReason: `+${attribution.dailyKwhPctChange}% daily jump vs ${attribution.previousBillLabel}`,
          effortLevel: "routine",
        });
      }
    }
  }

  return actions;
}

/**
 * Organizes all available + custom savings plan actions into 3 implementation phases
 * and computes combined investment, post-plan bill, payback, and target goal progress.
 */
export function summarizeDraftSavingsPlan(params: {
  allActions: ConservationAction[];
  appliedActionIds: string[];
  baselineMonthlyCostInr: number;
  targetSavingsInr: number;
}): DraftSavingsPlanSummary {
  const { allActions, appliedActionIds, baselineMonthlyCostInr, targetSavingsInr } =
    params;

  const phase1: ConservationAction[] = [];
  const phase2: ConservationAction[] = [];
  const phase3: ConservationAction[] = [];

  for (const act of allActions) {
    if (act.investmentInr === 0) {
      phase1.push(act);
    } else if (act.paybackMonths !== null && act.paybackMonths <= 12) {
      phase2.push(act);
    } else {
      phase3.push(act);
    }
  }

  const phases: DraftPlanPhase[] = [
    {
      id: "phase_1_zero_cost",
      title: "Phase 1 · Immediate ₹0 Operational Wins",
      subtitle: "Start today with zero upfront spend — checklists, timers, and setpoint discipline.",
      actions: phase1,
    },
    {
      id: "phase_2_quick_win",
      title: "Phase 2 · Quick-Payback Fixes (≤ 12 mo)",
      subtitle: "Low-cost maintenance or controls that recover cost within a year.",
      actions: phase2,
    },
    {
      id: "phase_3_capital",
      title: "Phase 3 · Capital Equipment Upgrades",
      subtitle: "Longer-payback hardware replacements (BLDC fans, 5★ inverter ACs).",
      actions: phase3,
    },
  ];

  const selectedActions = allActions.filter((a) => appliedActionIds.includes(a.id));
  const totalInvestmentInr = roundTo(
    selectedActions.reduce((s, a) => s + a.investmentInr, 0),
    0
  );
  const projectedMonthlyKwhSavings = roundTo(
    selectedActions.reduce((s, a) => s + a.estimatedMonthlyKwhReduction, 0),
    1
  );
  const rawMonthlySavingsInr = roundTo(
    selectedActions.reduce((s, a) => s + a.projectedMonthlySavingsInr, 0),
    0
  );
  // Prevent projected savings from exceeding the actual baseline monthly bill
  const projectedMonthlySavingsInr = Math.min(
    baselineMonthlyCostInr,
    rawMonthlySavingsInr
  );
  const projectedAnnualSavingsInr = roundTo(projectedMonthlySavingsInr * 12, 0);
  const projectedPostPlanBillInr = Math.max(
    0,
    roundTo(baselineMonthlyCostInr - projectedMonthlySavingsInr, 0)
  );
  const projectedBillReductionPct =
    baselineMonthlyCostInr > 0
      ? roundTo((projectedMonthlySavingsInr / baselineMonthlyCostInr) * 100, 1)
      : 0;

  const payback = calculatePayback(totalInvestmentInr, projectedMonthlySavingsInr);
  const safeTarget = Math.max(1, targetSavingsInr);
  const goalProgressPct = Math.min(
    100,
    roundTo((projectedMonthlySavingsInr / safeTarget) * 100, 0)
  );

  return {
    phases,
    selectedActions,
    baselineMonthlyCostInr,
    targetBillInr: Math.max(0, roundTo(baselineMonthlyCostInr - targetSavingsInr, 0)),
    targetSavingsInr,
    totalInvestmentInr,
    projectedMonthlyKwhSavings,
    projectedMonthlySavingsInr,
    projectedAnnualSavingsInr,
    projectedPostPlanBillInr,
    projectedBillReductionPct,
    combinedPaybackMonths: payback.paybackMonths,
    goalProgressPct,
    goalMet: projectedMonthlySavingsInr >= targetSavingsInr && targetSavingsInr > 0,
  };
}

export function buildDraftSavingsPlanMarkdown(params: {
  buildingName: string;
  targetBillLabel: string;
  ratePerKwh: number;
  summary: DraftSavingsPlanSummary;
}): string {
  const { buildingName, targetBillLabel, ratePerKwh, summary } = params;
  const lines: string[] = [];

  lines.push(`# WattWise Draft Electricity Savings Plan — ${buildingName}`);
  lines.push("");
  lines.push(`- **Baseline Period:** ${targetBillLabel} (30-day equiv: ${formatInr(summary.baselineMonthlyCostInr)} at ₹${ratePerKwh}/kWh)`);
  lines.push(`- **Target Savings Goal:** ${formatInr(summary.targetSavingsInr)}/mo (Target Bill: ${formatInr(summary.targetBillInr)}/mo)`);
  lines.push(`- **Drafted Plan Savings:** ${formatInr(summary.projectedMonthlySavingsInr)}/mo (${summary.projectedBillReductionPct}% reduction · ${formatInr(summary.projectedAnnualSavingsInr)}/yr)`);
  lines.push(`- **Projected Post-Plan Bill:** ${formatInr(summary.projectedPostPlanBillInr)}/mo`);
  lines.push(`- **Total Upfront Investment:** ${formatInr(summary.totalInvestmentInr)} (Payback: ${summary.combinedPaybackMonths === 0 ? "Immediate" : summary.combinedPaybackMonths !== null ? `${summary.combinedPaybackMonths} months` : "—"})`);
  lines.push("");
  lines.push("> *ESTIMATED PROJECTION: All figures are modeled assumptions pending post-implementation meter verification.*");
  lines.push("");

  for (const phase of summary.phases) {
    if (phase.actions.length === 0) continue;
    lines.push(`## ${phase.title}`);
    lines.push(phase.subtitle);
    lines.push("");
    for (const act of phase.actions) {
      const checked = summary.selectedActions.some((s) => s.id === act.id) ? "x" : " ";
      lines.push(
        `- [${checked}] **${act.title}** — Est. ${formatInr(act.projectedMonthlySavingsInr)}/mo (${act.estimatedMonthlyKwhReduction} kWh/mo) · Cost: ${formatInr(act.investmentInr)} · ${act.explanation}`
      );
    }
    lines.push("");
  }

  return lines.join("\n");
}

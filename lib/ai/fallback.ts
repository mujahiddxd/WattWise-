import type {
  AgentFinding,
  AttributionResult,
  ConservationAction,
  DetectedAnomaly,
  ExhibitMap,
  NormalizedBillRecord,
  QuestionnaireAnswers,
  VerdictRow,
} from "@/types";
import { formatInr, formatSignedPct } from "@/lib/calculations/format";
import {
  AC_SETPOINT_OPTIONS,
  MAINTENANCE_STATUS_OPTIONS,
  PERIOD_CHANGE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
} from "@/lib/ai/questionnaire-schema";
import type { BusinessLoadCheckResult } from "@/lib/calculations/business-load-check";

export interface FallbackCouncilContext {
  dataSourceMode: "hotel_demo" | "uploaded_csv";
  normalizedBills: NormalizedBillRecord[];
  attribution: AttributionResult | null;
  anomalies: DetectedAnomaly[];
  exhibits: ExhibitMap;
  questionnaireAnswers?: QuestionnaireAnswers | null;
  businessLoadCheck?: BusinessLoadCheckResult | null;
  availableActions: ConservationAction[];
}

function findUserInputExhibitId(exhibits: ExhibitMap): string | null {
  const found = Object.values(exhibits).find((e) => e.sourceType === "user_input");
  return found?.id ?? null;
}

function findBeeExhibitId(exhibits: ExhibitMap): string | null {
  const found = Object.values(exhibits).find((e) => e.sourceType === "bee_guideline");
  return found?.id ?? null;
}

function firstValid(exhibits: ExhibitMap, ...candidates: Array<string | undefined | null>): string[] {
  return candidates.filter((id): id is string => Boolean(id && exhibits[id]));
}

export function buildFallbackVerdictTable(ctx: FallbackCouncilContext): VerdictRow[] {
  const { anomalies, attribution, exhibits, dataSourceMode } = ctx;
  const ext = anomalies.find((a) => a.type === "extended_billing_period");
  const daily = anomalies.find((a) => a.type === "elevated_daily_consumption");
  const overnight = anomalies.find((a) => a.type === "overnight_baseload_jump");
  const unocc = anomalies.find((a) => a.type === "unoccupied_ac_operation");

  const rows: VerdictRow[] = [
    {
      finding: "Extended billing period",
      statusLabel: ext ? "Confirmed" : "Not detected",
      statusTone: ext ? "confirmed" : "insufficient",
      evidenceIds: firstValid(
        exhibits,
        ext?.evidenceIds[0],
        attribution?.exhibitIds.billingPeriodImpact
      ),
    },
    {
      finding: "Increased normalized daily consumption",
      statusLabel: daily ? "Confirmed" : "Within normal range",
      statusTone: daily ? "confirmed" : "insufficient",
      evidenceIds: firstValid(
        exhibits,
        daily?.evidenceIds[0],
        attribution?.exhibitIds.usageIncreaseImpact
      ),
    },
  ];

  if (dataSourceMode === "hotel_demo") {
    rows.push(
      {
        finding: "Increased overnight usage (00:00–05:00)",
        statusLabel: overnight ? "Confirmed from sample records" : "Not detected",
        statusTone: overnight ? "confirmed" : "insufficient",
        subFindingNote: "Sub-finding explaining the daily-usage increase",
        evidenceIds: firstValid(exhibits, overnight?.evidenceIds[0]),
      },
      {
        finding: "AC operation in unoccupied rooms",
        statusLabel: unocc ? "Supported by synthetic activity records" : "Not detected",
        statusTone: unocc ? "supported" : "insufficient",
        subFindingNote: "Sub-finding explaining the daily-usage increase",
        evidenceIds: firstValid(exhibits, unocc?.evidenceIds[0]),
      }
    );
  }

  rows.push({
    finding: "Equipment malfunction / faulty compressor",
    statusLabel: "Insufficient evidence",
    statusTone: "insufficient",
    subFindingNote: "Physical inspection by qualified staff recommended",
    evidenceIds: firstValid(exhibits, attribution?.exhibitIds.totalDifference),
  });

  return rows;
}

export function buildFallbackAgentFindings(
  ctx: FallbackCouncilContext
): Record<"forensics" | "efficiency" | "skeptic" | "auditor", AgentFinding> {
  const {
    attribution,
    anomalies,
    exhibits,
    questionnaireAnswers,
    businessLoadCheck,
    availableActions,
    dataSourceMode,
  } = ctx;
  const ext = anomalies.find((a) => a.type === "extended_billing_period");
  const daily = anomalies.find((a) => a.type === "elevated_daily_consumption");
  const overnight = anomalies.find((a) => a.type === "overnight_baseload_jump");
  const unocc = anomalies.find((a) => a.type === "unoccupied_ac_operation");
  const userExId = findUserInputExhibitId(exhibits);
  const beeExId = findBeeExhibitId(exhibits);

  const totalId = attribution?.exhibitIds.totalDifference ?? "E1";
  const periodId = attribution?.exhibitIds.billingPeriodImpact ?? totalId;
  const usageId = attribution?.exhibitIds.usageIncreaseImpact ?? totalId;
  const tariffId = attribution?.exhibitIds.tariffVarianceImpact ?? totalId;

  const forensicsBullets: AgentFinding["bullets"] = [];
  if (attribution) {
    forensicsBullets.push({
      text: `Your ${attribution.currentBillLabel} bill went up by ${formatInr(attribution.totalBillDifferenceInr)} (${formatSignedPct(attribution.totalBillPctChange)}), from ${formatInr(attribution.previousBillInr)} to ${formatInr(attribution.currentBillInr)}.`,
      evidenceIds: firstValid(exhibits, totalId, attribution.exhibitIds.previousBill, attribution.exhibitIds.currentBill),
      claimType: "confirmed_from_data",
    });
    forensicsBullets.push({
      text: `This bill covered ${attribution.currentBillDays} days instead of ${attribution.previousBillDays} days (${attribution.extraBillingDays >= 0 ? "+" : ""}${attribution.extraBillingDays} days), which explains ${formatInr(attribution.billingPeriodImpactInr)} of the increase.`,
      evidenceIds: firstValid(exhibits, periodId, ext?.evidenceIds[0]),
      claimType: "confirmed_from_data",
    });
    forensicsBullets.push({
      text: `Daily electricity use went from ${attribution.previousDailyKwh} to ${attribution.currentDailyKwh} kWh per day (${formatSignedPct(attribution.dailyKwhPctChange)}), adding ${formatInr(attribution.usageIncreaseImpactInr)}.`,
      evidenceIds: firstValid(exhibits, usageId, daily?.evidenceIds[0]),
      claimType: "confirmed_from_data",
    });
  }
  if (overnight) {
    forensicsBullets.push({
      text: `Nighttime usage (midnight–5 AM) jumped from ${overnight.baselineValue} to ${overnight.measuredValue} kWh/day (+${overnight.pctChange}%), which helps explain the higher daily usage.`,
      evidenceIds: firstValid(exhibits, overnight.evidenceIds[0]),
      claimType: "confirmed_from_data",
    });
  }

  const efficiencyBullets: AgentFinding["bullets"] = [];
  if (attribution) {
    efficiencyBullets.push({
      text: `Electricity rate changes added ${formatInr(attribution.tariffVarianceImpactInr)} compared to last month.`,
      evidenceIds: firstValid(exhibits, tariffId),
      claimType: "confirmed_from_data",
    });
  }
  if (unocc) {
    efficiencyBullets.push({
      text: `${unocc.affectedRoomNumbers?.length ?? 0} empty rooms (${unocc.affectedRoomNumbers?.join(", ")}) had ACs running over 1 hr/day (${unocc.measuredValue} kWh/day, ~${formatInr(unocc.estimatedImpactInr ?? 0)} over ${attribution?.currentBillDays ?? 36} days).`,
      evidenceIds: firstValid(exhibits, unocc.evidenceIds[0]),
      claimType: "possible_explanation",
    });
  }
  if (availableActions.length > 0) {
    const topAction = availableActions[0];
    efficiencyBullets.push({
      text: `Best free fix ("${topAction.title}") could save about ${formatInr(topAction.projectedMonthlySavingsInr)}/month (${topAction.estimatedMonthlyKwhReduction} kWh/mo).`,
      evidenceIds: firstValid(exhibits, topAction.evidenceIds[0] ?? usageId, beeExId),
      claimType: "possible_explanation",
    });
  } else {
    efficiencyBullets.push({
      text: `Your uploaded file only has total monthly bills, so we can't see individual appliances unless you add room or equipment details.`,
      evidenceIds: firstValid(exhibits, usageId, beeExId),
      claimType: "possible_explanation",
    });
  }

  const skepticBullets: AgentFinding["bullets"] = [
    {
      text: "A monthly bill alone cannot prove an AC or machine is broken — check equipment physically before buying replacements.",
      evidenceIds: firstValid(exhibits, totalId),
      claimType: "requires_inspection",
    },
    {
      text: "Nighttime usage and empty-room ACs are clues inside that same higher-daily-usage amount — don't add them on top of the total bill jump.",
      evidenceIds: firstValid(exhibits, usageId, overnight?.evidenceIds[0], unocc?.evidenceIds[0]),
      claimType: "confirmed_from_data",
    },
  ];
  if (questionnaireAnswers && !questionnaireAnswers.skipped) {
    const propLabel =
      questionnaireAnswers.businessTypeLabel?.trim() ||
      PROPERTY_TYPE_OPTIONS.find((o) => o.value === questionnaireAnswers.propertyType)
        ?.label ||
      questionnaireAnswers.propertyType;
    const changeLabels = questionnaireAnswers.periodChanges
      .map((c) => PERIOD_CHANGE_OPTIONS.find((o) => o.value === c)?.label ?? c)
      .join(", ");
    const setpointLabel =
      AC_SETPOINT_OPTIONS.find((o) => o.value === questionnaireAnswers.acSetpointRange)
        ?.label ?? questionnaireAnswers.acSetpointRange;
    const maintLabel =
      MAINTENANCE_STATUS_OPTIONS.find(
        (o) => o.value === questionnaireAnswers.maintenanceStatus
      )?.label ?? questionnaireAnswers.maintenanceStatus;
    const hoursDetail =
      questionnaireAnswers.primaryHeavyAppliance !== "none" &&
      questionnaireAnswers.previousDailyHours !== undefined &&
      questionnaireAnswers.currentDailyHours !== undefined
        ? `; primary load ${questionnaireAnswers.primaryHeavyAppliance} reported ${questionnaireAnswers.previousDailyHours}→${questionnaireAnswers.currentDailyHours} hrs/day`
        : "";
    const buildingScaleParts: string[] = [];
    if (questionnaireAnswers.roomCount !== undefined && questionnaireAnswers.roomCount > 0) {
      buildingScaleParts.push(`${questionnaireAnswers.roomCount} flats/units`);
    }
    if (businessLoadCheck && businessLoadCheck.items.length > 0) {
      buildingScaleParts.push(
        `${businessLoadCheck.totalConnectedWatts.toLocaleString("en-IN")} W connected (${businessLoadCheck.explainedPct}% of bill)`
      );
    } else if (questionnaireAnswers.acCount !== undefined) {
      buildingScaleParts.push(`${questionnaireAnswers.acCount} ACs`);
    }
    const buildingScaleText =
      buildingScaleParts.length > 0 ? ` [${buildingScaleParts.join(", ")}]` : "";
    const equipDetail =
      questionnaireAnswers.equipmentItems &&
      questionnaireAnswers.equipmentItems.length > 0
        ? `; equipment reported: ${questionnaireAnswers.equipmentItems
            .map(
              (e) =>
                `${e.name}${e.count ? ` (${e.count}x)` : ""} ${e.previousDailyHours}→${e.currentDailyHours} hrs/day`
            )
            .join(", ")}`
        : "";
    const situationText = questionnaireAnswers.situationDescription?.trim()
      ? `; user note: "${questionnaireAnswers.situationDescription.trim()}"`
      : "";
    const setpointClause =
      questionnaireAnswers.acSetpointRange !== "no_ac"
        ? `, typical AC setpoint ${setpointLabel}`
        : ", no AC reported";
    skepticBullets.push({
      text: `USER REPORTED ≠ METER EVIDENCE (${propLabel}${buildingScaleText}): reported "${changeLabels}"${hoursDetail}${equipDetail}${setpointClause}, maintenance status "${maintLabel}"${situationText} — treated strictly as self-reported context, distinct from meter evidence.`,
      evidenceIds: firstValid(exhibits, userExId ?? totalId),
      claimType: "user_reported",
    });
  }
  if (businessLoadCheck && businessLoadCheck.items.length > 0) {
    efficiencyBullets.push({
      text: businessLoadCheck.checkSummary,
      evidenceIds: firstValid(exhibits, userExId ?? usageId),
      claimType: "user_reported",
    });
  }
  if (dataSourceMode === "hotel_demo") {
    skepticBullets.push({
      text: "Room-level AC estimates are derived from synthetic modelled records. Real-world deployment requires keycard logs, occupancy sensors, or submeters to confirm room attribution.",
      evidenceIds: firstValid(exhibits, unocc?.evidenceIds[0] ?? usageId),
      claimType: "requires_inspection",
    });
  }

  const auditorBullets: AgentFinding["bullets"] = [];
  if (attribution) {
    auditorBullets.push({
      text: `Total bill change (${formatInr(attribution.totalBillDifferenceInr)}) = ${formatInr(attribution.billingPeriodImpactInr)} from extra days + ${formatInr(attribution.usageIncreaseImpactInr)} from higher daily use + ${formatInr(attribution.tariffVarianceImpactInr)} from rate changes.`,
      evidenceIds: firstValid(exhibits, totalId, periodId, usageId, tariffId),
      claimType: "confirmed_from_data",
    });
  }
  if (overnight || unocc) {
    auditorBullets.push({
      text: `Check what is running overnight and make sure empty rooms are switched off first.`,
      evidenceIds: firstValid(exhibits, overnight?.evidenceIds[0], unocc?.evidenceIds[0]),
      claimType: "possible_explanation",
    });
  }
  auditorBullets.push({
    text:
      availableActions.length > 0
        ? `Start with ${availableActions.filter((a) => a.investmentInr === 0).length} free schedule fixes before spending money on new equipment.`
        : "Track daily opening/closing hours or big appliances next to see what is driving the extra daily usage.",
    evidenceIds: firstValid(exhibits, beeExId ?? totalId),
    claimType: "requires_inspection",
  });

  const userNoteSnippet =
    questionnaireAnswers &&
    !questionnaireAnswers.skipped &&
    questionnaireAnswers.situationDescription?.trim()
      ? ` Based on your note ("${questionnaireAnswers.situationDescription.trim()}"), verify those operating hours first.`
      : "";

  return {
    forensics: {
      agentId: "forensics",
      agentName: "Forensics Agent",
      roleTitle: "Billing & Anomaly Forensics",
      status: "completed",
      summary: attribution
        ? `${formatInr(attribution.billingPeriodImpactInr)} of the increase is just extra billing days, and ${formatInr(attribution.usageIncreaseImpactInr)} is from using more electricity each day.`
        : "Need at least 2 bills to compare month over month.",
      bullets: forensicsBullets.length > 0 ? forensicsBullets : [{ text: "No unusual changes found.", evidenceIds: firstValid(exhibits, totalId), claimType: "confirmed_from_data" }],
      limitations: ["Sample hotel data uses synthetic records."],
    },
    efficiency: {
      agentId: "efficiency",
      agentName: "Tariff & Efficiency Agent",
      roleTitle: "Tariff Structure & Load Optimization",
      status: "completed",
      summary:
        availableActions.length > 0
          ? `Found ${availableActions.length} practical ways to cut waste, starting with free schedule fixes.`
          : "Checked your electricity rate; equipment-level tips need appliance or room details.",
      bullets: efficiencyBullets,
      limitations: ["Savings numbers are estimates, not guaranteed."],
    },
    skeptic: {
      agentId: "skeptic",
      agentName: "Skeptic Agent",
      roleTitle: "Adversarial Assumption Checker",
      status: "completed",
      summary: "Double-checked that we aren't guessing broken equipment or counting the same rupees twice.",
      bullets: skepticBullets,
      limitations: ["Bills alone cannot show physical machine condition."],
    },
    auditor: {
      agentId: "auditor",
      agentName: "Chief Auditor",
      roleTitle: "Consolidated Verdict & Action Plan",
      status: "completed",
      summary: attribution
        ? `Your bill rose by ${formatInr(attribution.totalBillDifferenceInr)}. Check the free operational fixes below before buying anything new.${userNoteSnippet}`
        : `Preliminary review complete for your single bill.${userNoteSnippet}`,
      bullets: auditorBullets,
      limitations: ["Estimated savings should be checked against next month's bill."],
    },
  };
}

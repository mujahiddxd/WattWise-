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

export interface FallbackCouncilContext {
  dataSourceMode: "hotel_demo" | "uploaded_csv";
  normalizedBills: NormalizedBillRecord[];
  attribution: AttributionResult | null;
  anomalies: DetectedAnomaly[];
  exhibits: ExhibitMap;
  questionnaireAnswers?: QuestionnaireAnswers | null;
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
  const { attribution, anomalies, exhibits, questionnaireAnswers, availableActions, dataSourceMode } = ctx;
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
      text: `${attribution.currentBillLabel} bill rose by ${formatInr(attribution.totalBillDifferenceInr)} (${formatSignedPct(attribution.totalBillPctChange)}), from ${formatInr(attribution.previousBillInr)} to ${formatInr(attribution.currentBillInr)}.`,
      evidenceIds: firstValid(exhibits, totalId, attribution.exhibitIds.previousBill, attribution.exhibitIds.currentBill),
      claimType: "confirmed_from_data",
    });
    forensicsBullets.push({
      text: `Billing duration changed from ${attribution.previousBillDays} to ${attribution.currentBillDays} days (${attribution.extraBillingDays >= 0 ? "+" : ""}${attribution.extraBillingDays} d), accounting for ${formatInr(attribution.billingPeriodImpactInr)} of the delta.`,
      evidenceIds: firstValid(exhibits, periodId, ext?.evidenceIds[0]),
      claimType: "confirmed_from_data",
    });
    forensicsBullets.push({
      text: `After billing-day normalization, daily usage moved from ${attribution.previousDailyKwh} to ${attribution.currentDailyKwh} kWh/day (${formatSignedPct(attribution.dailyKwhPctChange)}), accounting for ${formatInr(attribution.usageIncreaseImpactInr)}.`,
      evidenceIds: firstValid(exhibits, usageId, daily?.evidenceIds[0]),
      claimType: "confirmed_from_data",
    });
  }
  if (overnight) {
    forensicsBullets.push({
      text: `Overnight base-load (00:00–05:00) rose from ${overnight.baselineValue} to ${overnight.measuredValue} kWh/day (+${overnight.pctChange}%). This is a sub-finding explaining the daily-usage slice, not extra rupees on top of the total bill delta.`,
      evidenceIds: firstValid(exhibits, overnight.evidenceIds[0]),
      claimType: "confirmed_from_data",
    });
  }

  const efficiencyBullets: AgentFinding["bullets"] = [];
  if (attribution) {
    efficiencyBullets.push({
      text: `Effective tariff rate variance contributed ${formatInr(attribution.tariffVarianceImpactInr)} between billing periods (editable demo tariff assumption).`,
      evidenceIds: firstValid(exhibits, tariffId),
      claimType: "confirmed_from_data",
    });
  }
  if (unocc) {
    efficiencyBullets.push({
      text: `Synthetic occupancy + schedule records show ${unocc.affectedRoomNumbers?.length ?? 0} unoccupied rooms (${unocc.affectedRoomNumbers?.join(", ")}) running ACs >1 hr/day (${unocc.measuredValue} kWh/day, projected ${formatInr(unocc.estimatedImpactInr ?? 0)} over ${attribution?.currentBillDays ?? 36} days).`,
      evidenceIds: firstValid(exhibits, unocc.evidenceIds[0]),
      claimType: "possible_explanation",
    });
  }
  if (availableActions.length > 0) {
    const topAction = availableActions[0];
    efficiencyBullets.push({
      text: `Top zero-cost action ("${topAction.title}") has a modeled projection of ${formatInr(topAction.projectedMonthlySavingsInr)}/month (${topAction.estimatedMonthlyKwhReduction} kWh/mo) — not a measured saving.`,
      evidenceIds: firstValid(exhibits, topAction.evidenceIds[0] ?? usageId, beeExId),
      claimType: "possible_explanation",
    });
  } else {
    efficiencyBullets.push({
      text: `Uploaded bill CSV contains whole-building totals only; appliance-level efficiency comparisons require submeter or inventory data.`,
      evidenceIds: firstValid(exhibits, usageId, beeExId),
      claimType: "possible_explanation",
    });
  }

  const skepticBullets: AgentFinding["bullets"] = [
    {
      text: "Monthly totals alone cannot prove a broken AC compressor or wiring fault. Flagged patterns require physical inspection before purchasing replacements.",
      evidenceIds: firstValid(exhibits, totalId),
      claimType: "requires_inspection",
    },
    {
      text: "Never double-count sub-findings: overnight base-load jump and unoccupied room ACs both explain the same ₹ daily-usage slice — do not add them on top of the total bill difference.",
      evidenceIds: firstValid(exhibits, usageId, overnight?.evidenceIds[0], unocc?.evidenceIds[0]),
      claimType: "confirmed_from_data",
    },
  ];
  if (questionnaireAnswers && !questionnaireAnswers.skipped) {
    const propLabel =
      PROPERTY_TYPE_OPTIONS.find((o) => o.value === questionnaireAnswers.propertyType)
        ?.label ?? questionnaireAnswers.propertyType;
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
    if (questionnaireAnswers.roomCount !== undefined) {
      buildingScaleParts.push(`${questionnaireAnswers.roomCount} rooms`);
    }
    if (questionnaireAnswers.acCount !== undefined) {
      buildingScaleParts.push(`${questionnaireAnswers.acCount} ACs`);
    }
    const buildingScaleText =
      buildingScaleParts.length > 0 ? ` [${buildingScaleParts.join(", ")}]` : "";
    const situationText = questionnaireAnswers.situationDescription?.trim()
      ? `; user note: "${questionnaireAnswers.situationDescription.trim()}"`
      : "";
    skepticBullets.push({
      text: `USER REPORTED ≠ METER EVIDENCE (${propLabel}${buildingScaleText}): reported "${changeLabels}"${hoursDetail}, typical AC setpoint ${setpointLabel}, maintenance status "${maintLabel}"${situationText} — treated strictly as self-reported context, distinct from meter evidence.`,
      evidenceIds: firstValid(exhibits, userExId ?? totalId),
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
      text: `Strict reconciliation confirmed: ${formatInr(attribution.totalBillDifferenceInr)} = ${formatInr(attribution.billingPeriodImpactInr)} (billing days) + ${formatInr(attribution.usageIncreaseImpactInr)} (higher daily usage) + ${formatInr(attribution.tariffVarianceImpactInr)} (tariff variance).`,
      evidenceIds: firstValid(exhibits, totalId, periodId, usageId, tariffId),
      claimType: "confirmed_from_data",
    });
  }
  if (overnight || unocc) {
    auditorBullets.push({
      text: `Primary investigation leads are overnight common-area/base-load schedules and unattended ACs in unoccupied rooms — both supported by synthetic records and pending physical check.`,
      evidenceIds: firstValid(exhibits, overnight?.evidenceIds[0], unocc?.evidenceIds[0]),
      claimType: "possible_explanation",
    });
  }
  auditorBullets.push({
    text:
      availableActions.length > 0
        ? `Prioritize ${availableActions.filter((a) => a.investmentInr === 0).length} zero-cost schedule actions before capital replacements; all savings shown are assumption-based projections.`
        : "Collect operating-hours logs and submeter checks next to narrow the cause of the normalized daily consumption change.",
    evidenceIds: firstValid(exhibits, beeExId ?? totalId),
    claimType: "requires_inspection",
  });

  return {
    forensics: {
      agentId: "forensics",
      agentName: "Forensics Agent",
      roleTitle: "Billing & Anomaly Forensics",
      status: "completed",
      summary: attribution
        ? `Isolated ${formatInr(attribution.billingPeriodImpactInr)} from extended billing days and ${formatInr(attribution.usageIncreaseImpactInr)} from genuine daily-usage growth.`
        : "Insufficient billing periods for multi-month comparison.",
      bullets: forensicsBullets.length > 0 ? forensicsBullets : [{ text: "No anomalies calculated.", evidenceIds: firstValid(exhibits, totalId), claimType: "confirmed_from_data" }],
      limitations: ["Uses synthetic demo records when running the GreenStay Hotel scenario."],
    },
    efficiency: {
      agentId: "efficiency",
      agentName: "Tariff & Efficiency Agent",
      roleTitle: "Tariff Structure & Load Optimization",
      status: "completed",
      summary:
        availableActions.length > 0
          ? `Identified ${availableActions.length} dataset-derived conservation actions led by zero-cost schedule changes.`
          : "Analyzed tariff variance; appliance actions require submeter/inventory data.",
      bullets: efficiencyBullets,
      limitations: ["BEE setpoint savings (~6%/°C) and replacement wattages are editable assumptions, not guarantees."],
    },
    skeptic: {
      agentId: "skeptic",
      agentName: "Skeptic Agent",
      roleTitle: "Adversarial Assumption Checker",
      status: "completed",
      summary: "Challenged fault claims, prevented double-counting of sub-findings, and separated user input from meter evidence.",
      bullets: skepticBullets,
      limitations: ["Cannot validate physical maintenance condition from bill/schedule files alone."],
    },
    auditor: {
      agentId: "auditor",
      agentName: "Chief Auditor",
      roleTitle: "Consolidated Verdict & Action Plan",
      status: "completed",
      summary: attribution
        ? `Reconciled the exact ${formatInr(attribution.totalBillDifferenceInr)} change with transparent uncertainty and prioritized zero-cost checks first.`
        : "Completed preliminary single-period audit review.",
      bullets: auditorBullets,
      limitations: ["Projected savings are NOT measured reductions until verified with post-change meter readings."],
    },
  };
}

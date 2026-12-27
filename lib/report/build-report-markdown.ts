import type {
  ApplianceRecord,
  AttributionResult,
  ConservationAction,
  DetectedAnomaly,
  ExhibitMap,
  InvestigationResult,
  NormalizedBillRecord,
  ReplacementOption,
} from "@/types";
import type { WholeBuildingSimResult } from "@/lib/simulation/hotel-savings-lab";
import type { GeneratedCustomBuilding } from "@/lib/simulation/custom-building";
import type { ActiveBuildingOrigin } from "@/lib/calculations/active-model";
import { compareApplianceAlternative } from "@/lib/calculations/appliance-energy";
import { formatInr } from "@/lib/calculations/format";

export interface AuditReportPayload {
  buildingName: string;
  locationLabel: string;
  dataSourceMode: "hotel_demo" | "uploaded_csv";
  originKind?: ActiveBuildingOrigin | "uploaded_csv";
  gapAnalysis?: GeneratedCustomBuilding["gapAnalysis"] | null;
  investigationId: string;
  normalizedBills: NormalizedBillRecord[];
  attribution: AttributionResult | null;
  anomalies: DetectedAnomaly[];
  investigationResult: InvestigationResult | null;
  availableActions: ConservationAction[];
  appliedActionIds: string[];
  simResult: WholeBuildingSimResult | null;
  appliances: ApplianceRecord[];
  replacementOptions: ReplacementOption[];
  ratePerKwh: number;
  beeSetpointPctPerDegree: number;
  exhibits: ExhibitMap;
}

export const MANDATORY_REPORT_DISCLAIMER =
  "This report contains simulated energy conservation projections. Actual electricity reductions have not been measured or independently verified.";

/**
 * Pure deterministic Markdown generator covering all 13 PLAN.md Section 18 sections.
 */
export function buildAuditReportMarkdown(p: AuditReportPayload): string {
  const lines: string[] = [];

  lines.push(`# WattWise Electricity Audit Report — ${p.buildingName}`);
  lines.push("");
  lines.push(`> **DISCLAIMER:** ${MANDATORY_REPORT_DISCLAIMER}`);
  lines.push("");
  lines.push(`- **Investigation ID:** \`${p.investigationId}\``);
  lines.push(`- **Location:** ${p.locationLabel}`);
  lines.push(
    `- **Data Source:** ${
      p.originKind === "uploaded_room_csv"
        ? "Uploaded Bills + Room Submeter CSV"
        : p.originKind === "custom_builder"
          ? "User-Configured Custom Building Model"
          : p.originKind === "custom_devices_only"
            ? "Uploaded Bills + User-Added Custom Devices"
            : p.dataSourceMode === "hotel_demo"
              ? "SYNTHETIC DEMO DATA (Modelled Room-Level Estimates)"
              : "Uploaded Whole-Building Bills (CSV/OCR)"
    }`
  );
  lines.push(`- **Editable Tariff Assumption:** ₹${p.ratePerKwh}/kWh`);
  lines.push(`- **Permanent Exhibits Tracked:** ${Object.keys(p.exhibits).length}`);
  lines.push("");

  lines.push("## 1. Building Profile");
  lines.push(`- Name: **${p.buildingName}**`);
  lines.push(`- Location: ${p.locationLabel}`);
  lines.push(
    `- Tracked Appliances: ${
      p.appliances.length > 0
        ? p.appliances.length
        : "None (whole-building bill upload — no room/appliance inventory)"
    }`
  );
  if (p.gapAnalysis) {
    lines.push(
      `- Expected vs Actual Bill Gap: Modelled ${p.gapAnalysis.expectedModelledDailyKwh} kWh/day vs Billed ${p.gapAnalysis.actualBilledDailyKwh} kWh/day (${p.gapAnalysis.unexplainedGapDailyKwh >= 0 ? "+" : ""}${p.gapAnalysis.unexplainedGapDailyKwh} kWh/day)`
    );
  }
  lines.push("");

  lines.push("## 2. Electricity Bill History & 3. Normalized Consumption");
  lines.push("| Period | Dates | Days | Total kWh | kWh/Day | Rate (₹/kWh) | Bill (₹) | Daily Cost (₹) |");
  lines.push("|---|---|---:|---:|---:|---:|---:|---:|");
  for (const b of p.normalizedBills) {
    lines.push(
      `| ${b.billLabel} | ${b.startDate} → ${b.endDate} | ${b.billingDays} | ${b.totalKwh.toLocaleString("en-IN")} | ${b.dailyKwh} | ₹${b.effectiveRatePerKwh.toFixed(2)} | ${formatInr(b.totalBillInr)} | ${formatInr(b.dailyCostInr, 2)} |`
    );
  }
  lines.push("");

  lines.push("## 4. Identified Anomalies");
  if (p.anomalies.length === 0) {
    lines.push("No anomalies exceeded detection thresholds.");
  } else {
    for (const a of p.anomalies) {
      const tag = a.isSubFinding ? " *(Sub-finding explaining daily-usage increase)*" : "";
      lines.push(
        `- **${a.title}**${tag} — ${a.summary} (${a.evidenceIds.map((e) => `[${e}]`).join(" ")})`
      );
    }
  }
  lines.push("");

  lines.push("## 5. Rupee Attribution");
  if (p.attribution) {
    const at = p.attribution;
    lines.push(`- **Previous Bill (${at.previousBillLabel}):** ${formatInr(at.previousBillInr)} (${at.previousBillDays} days)`);
    lines.push(`- **Current Bill (${at.currentBillLabel}):** ${formatInr(at.currentBillInr)} (${at.currentBillDays} days)`);
    lines.push(`- **Total Bill Difference:** ${formatInr(at.totalBillDifferenceInr)} (${at.totalBillPctChange > 0 ? "+" : ""}${at.totalBillPctChange}%)`);
    lines.push(`  - Extended Billing Period: ${formatInr(at.billingPeriodImpactInr)} ([${at.exhibitIds.billingPeriodImpact}])`);
    lines.push(`  - Higher Daily Consumption: ${formatInr(at.usageIncreaseImpactInr)} ([${at.exhibitIds.usageIncreaseImpact}])`);
    lines.push(`  - Tariff Variance: ${formatInr(at.tariffVarianceImpactInr)} ([${at.exhibitIds.tariffVarianceImpact}])`);
    lines.push(`- **Reconciliation Delta:** ${formatInr(at.reconciliationDeltaInr, 2)} (${at.isReconciled ? "EXACT MATCH" : "CHECK"})`);
    if (at.fullHistorySummary) {
      const fh = at.fullHistorySummary;
      lines.push(
        `- **All ${fh.totalMonthsCount} Bills Combined:** ${fh.totalKwhAllBills.toLocaleString("en-IN")} kWh across ${fh.totalDaysCovered} days · Total ${formatInr(fh.totalBillInrAllBills)} · Weighted Meter Rate ₹${fh.weightedMeterRatePerKwh.toFixed(2)}/kWh`
      );
      lines.push(
        `- **Prior ${fh.previousMonthsCount}-Month Baseline Avg:** ${fh.previousMonthsAvgDailyKwh} kWh/day @ ₹${fh.previousMonthsAvgRatePerKwh.toFixed(2)}/kWh (${formatInr(fh.previousMonthsAvgBillInr)} avg bill)`
      );
    }
  } else {
    lines.push("Insufficient billing periods for attribution.");
  }
  lines.push("");

  lines.push("## 6. Four-Member AI Council Findings");
  if (p.investigationResult) {
    lines.push(`- **Execution Mode:** ${p.investigationResult.providerLabel} (\`${p.investigationResult.executionMode}\`)`);
    lines.push(`- **Stripped Hallucinated Citations:** ${p.investigationResult.strippedCitationCount}`);
    for (const agent of Object.values(p.investigationResult.agents)) {
      lines.push(`### ${agent.agentName} (${agent.roleTitle})`);
      lines.push(agent.summary);
      for (const b of agent.bullets) {
        lines.push(`- [${b.claimType}] ${b.text} (${b.evidenceIds.map((e) => `[${e}]`).join(" ")})`);
      }
      lines.push("");
    }
  } else {
    lines.push("AI Council has not been executed in this session yet. Visit `/investigation` to run it.");
  }
  lines.push("");

  lines.push("## 7. Final Investigation Verdict");
  if (p.investigationResult) {
    lines.push("| Finding | Status | Evidence |");
    lines.push("|---|---|---|");
    for (const row of p.investigationResult.verdictTable) {
      lines.push(`| ${row.finding} | ${row.statusLabel} | ${row.evidenceIds.map((e) => `[${e}]`).join(" ")} |`);
    }
  } else {
    lines.push("Pending AI Council run.");
  }
  lines.push("");

  lines.push("## 8. Recommended Conservation Actions");
  if (p.availableActions.length === 0) {
    lines.push("No appliance-level actions available for whole-building CSV.");
  } else {
    for (const act of p.availableActions) {
      const applied = p.appliedActionIds.includes(act.id) ? "APPLIED" : "NOT APPLIED";
      lines.push(
        `- **${act.title}** [${applied}] — Est. ${formatInr(act.projectedMonthlySavingsInr)}/mo (${act.estimatedMonthlyKwhReduction} kWh/mo), Invest: ${formatInr(act.investmentInr)}, Payback: ${act.paybackMonths === 0 ? "Immediate" : act.paybackMonths !== null ? `${act.paybackMonths} mo` : "No recovery"}`
      );
    }
  }
  lines.push("");

  lines.push("## 9. Applied Simulation Changes & 11. Projected Savings");
  const appliedActsForSec9 = p.availableActions.filter((a) => p.appliedActionIds.includes(a.id));
  if (p.simResult) {
    lines.push(`- **Baseline (30d equiv):** ${p.simResult.baselineMonthlyKwh} kWh / ${formatInr(p.simResult.baselineMonthlyCostInr)}`);
    lines.push(`- **Simulated (30d equiv):** ${p.simResult.simulatedMonthlyKwh} kWh / ${formatInr(p.simResult.simulatedMonthlyCostInr)}`);
    lines.push(`- **Projected Monthly Savings:** ${p.simResult.projectedMonthlyKwhSavings} kWh / ${formatInr(p.simResult.projectedMonthlySavingsInr)} *(ESTIMATED PROJECTION)*`);
    lines.push(`- **Projected Annual Savings:** ${formatInr(p.simResult.projectedAnnualSavingsInr)} *(ESTIMATED PROJECTION)*`);
  } else if (appliedActsForSec9.length > 0) {
    const kwhSav = appliedActsForSec9.reduce((s, a) => s + a.estimatedMonthlyKwhReduction, 0);
    const inrSav = appliedActsForSec9.reduce((s, a) => s + a.projectedMonthlySavingsInr, 0);
    lines.push(`- **Applied Plan Actions:** ${appliedActsForSec9.length}`);
    lines.push(`- **Projected Monthly Savings:** ${kwhSav.toFixed(1)} kWh / ${formatInr(inrSav)} *(ESTIMATED PROJECTION)*`);
    lines.push(`- **Projected Annual Savings:** ${formatInr(inrSav * 12)} *(ESTIMATED PROJECTION)*`);
  } else {
    lines.push("No simulation data available.");
  }
  lines.push("");

  lines.push("## 10. Appliance Comparisons (Synthetic Specs, 8 hrs/day)");
  const sampleAc = p.appliances.find((a) => a.type === "ac");
  const acOpts = p.replacementOptions.filter((o) => o.applianceType === "ac");
  if (sampleAc && acOpts.length > 0) {
    lines.push("| Model | Power | Monthly kWh | Est. Monthly Savings | Investment | Payback |");
    lines.push("|---|---|---:|---:|---:|---:|");
    for (const opt of acOpts) {
      const cmp = compareApplianceAlternative(sampleAc, 8, opt, p.ratePerKwh, 30);
      lines.push(
        `| ${opt.brand} ${opt.energyRating} | ${opt.avgOperatingPowerWatts}W | ${cmp.alternative.monthlyKwh} | ${formatInr(cmp.projectedMonthlyCostSavingsInr)} | ${formatInr(opt.estimatedInvestmentInr)} | ${cmp.paybackMonths !== null ? `${cmp.paybackMonths} mo` : "—"} |`
      );
    }
  } else {
    lines.push("No AC appliance inventory active for comparison.");
  }
  lines.push("");

  lines.push("## 12. Investment Recovery Summary");
  const appliedActs = p.availableActions.filter((a) => p.appliedActionIds.includes(a.id));
  const totalInv = appliedActs.reduce((s, a) => s + a.investmentInr, 0);
  const totalSav = appliedActs.reduce((s, a) => s + a.projectedMonthlySavingsInr, 0);
  const payback =
    totalInv === 0 ? "Immediate (₹0 upfront)" : totalSav > 0 ? `${(totalInv / totalSav).toFixed(1)} months` : "Does not recover";
  lines.push(`- Applied Actions: ${appliedActs.length}`);
  lines.push(`- Total Investment: ${formatInr(totalInv)}`);
  lines.push(`- Combined Est. Monthly Savings: ${formatInr(totalSav)}`);
  lines.push(`- Estimated Payback: ${payback}`);
  lines.push("");

  lines.push("## 13. Assumptions, BEE Context & Limitations");
  lines.push("- **BEE Research Anchor:** Bureau of Energy Efficiency, Ministry of Power, Government of India — https://beeindia.gov.in/show_content.php?level=1&lid=5&ls_id=111");
  lines.push(`- **AC Setpoint Assumption:** ~${p.beeSetpointPctPerDegree}% cooling reduction per +1°C toward 24°C (editable modeling assumption, not a guarantee).`);
  lines.push(`- **Tariff Assumption:** ₹${p.ratePerKwh}/kWh (editable; actual DISCOM tariffs vary by slab, fixed charge, FAC, and duty).`);
  lines.push("- **Fault Boundary:** Monthly bills alone cannot prove specific appliance defects; physical inspection is required.");
  lines.push(`- **Final Disclaimer:** ${MANDATORY_REPORT_DISCLAIMER}`);

  return lines.join("\n");
}

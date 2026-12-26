"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { Printer, FileText, Download, ShieldAlert, CheckCircle2 } from "lucide-react";
import { TopNav } from "@/components/ui/TopNav";
import { EvidenceDrawer } from "@/components/ui/EvidenceDrawer";
import { ExhibitBadge } from "@/components/ui/ExhibitBadge";
import { useInvestigationStore } from "@/store/investigationStore";
import { useSimulationStore } from "@/store/simulationStore";
import { buildHotelConservationActions } from "@/lib/recommendations/hotel-actions";
import { computeWholeBuildingSimulation } from "@/lib/simulation/hotel-savings-lab";
import { compareApplianceAlternative } from "@/lib/calculations/appliance-energy";
import { resolveActiveBuildingModel } from "@/lib/calculations/active-model";
import {
  resolveActiveRatePerKwh,
  type SerializableHotelDataset,
} from "@/lib/calculations/client-engine";
import {
  MANDATORY_REPORT_DISCLAIMER,
  buildAuditReportMarkdown,
} from "@/lib/report/build-report-markdown";
import { formatInr, formatSignedPct } from "@/lib/calculations/format";
import type {
  AttributionResult,
  DetectedAnomaly,
  ExhibitMap,
  NormalizedBillRecord,
  ReconciliationSummary,
  TariffBreakdown,
} from "@/types";

interface AuditReportClientProps {
  initialData: {
    investigationId: string;
    dataset: SerializableHotelDataset;
    reconciliation: ReconciliationSummary;
    normalizedBills: NormalizedBillRecord[];
    attribution: AttributionResult;
    anomalies: DetectedAnomaly[];
    currentTariffBreakdown: TariffBreakdown;
    exhibits: ExhibitMap;
  };
}

export function AuditReportClient({ initialData }: AuditReportClientProps) {
  const hydrateFromServer = useInvestigationStore((s) => s.hydrateFromServer);
  const hydrated = useInvestigationStore((s) => s.hydrated);
  const investigationId = useInvestigationStore((s) => s.investigationId);
  const dataSourceMode = useInvestigationStore((s) => s.dataSourceMode);
  const uploadedFileName = useInvestigationStore((s) => s.uploadedFileName);
  const originalHotelDataset = useInvestigationStore((s) => s.originalHotelDataset);
  const normalizedBills = useInvestigationStore((s) => s.normalizedBills);
  const attribution = useInvestigationStore((s) => s.attribution);
  const anomalies = useInvestigationStore((s) => s.anomalies);
  const exhibits = useInvestigationStore((s) => s.exhibits);
  const tariffConfig = useInvestigationStore((s) => s.tariffConfig);
  const currentTariffBreakdown = useInvestigationStore((s) => s.currentTariffBreakdown);
  const investigationResult = useInvestigationStore((s) => s.investigationResult);
  const appliedActionIds = useInvestigationStore((s) => s.appliedActionIds);

  const roomOverrides = useSimulationStore((s) => s.roomOverrides);
  const globalControls = useSimulationStore((s) => s.globalControls);
  const beeSetpointPctPerDegree = useSimulationStore((s) => s.beeSetpointPctPerDegree);
  const customBuilding = useSimulationStore((s) => s.customBuilding);
  const customDevices = useSimulationStore((s) => s.customDevices);

  useEffect(() => {
    hydrateFromServer(initialData);
  }, [hydrateFromServer, initialData]);

  const dataset = originalHotelDataset ?? initialData.dataset;
  const bills = hydrated ? normalizedBills : initialData.normalizedBills;
  const attr = hydrated ? attribution : initialData.attribution;
  const activeAnoms = hydrated ? anomalies : initialData.anomalies;
  const activeExhibits = hydrated ? exhibits : initialData.exhibits;
  const activeTariffBreakdown = hydrated
    ? currentTariffBreakdown
    : initialData.currentTariffBreakdown;
  const latestBill = bills[bills.length - 1];
  const ratePerKwh = resolveActiveRatePerKwh({
    tariffConfig,
    currentTariffBreakdown: activeTariffBreakdown,
    latestBill,
  });
  const prevLabel = bills[bills.length - 2]?.billLabel ?? bills[0]?.billLabel ?? "July 2026";
  const targetLabel = latestBill?.billLabel ?? "August 2026";
  const actualBilledDailyKwh = latestBill?.dailyKwh ?? 0;

  const activeModel = useMemo(
    () =>
      resolveActiveBuildingModel({
        dataSourceMode,
        hotelDataset: dataset,
        customBuilding,
        customDevices,
        targetBillLabel: targetLabel,
        actualBilledDailyKwh,
      }),
    [dataSourceMode, dataset, customBuilding, customDevices, targetLabel, actualBilledDailyKwh]
  );

  const buildingName = activeModel
    ? activeModel.building.name
    : uploadedFileName
      ? `Uploaded Bills (${uploadedFileName})`
      : "Uploaded Building Bills";
  const locationLabel = activeModel
    ? `${activeModel.building.location.city}, ${activeModel.building.location.state}`
    : "Whole-building export";

  const availableActions = useMemo(
    () =>
      activeModel
        ? buildHotelConservationActions({
            appliances: activeModel.appliances,
            operatingSchedules: activeModel.operatingSchedules,
            occupancy: activeModel.occupancy,
            replacementOptions: dataset.replacementOptions,
            normalizedBills: bills,
            anomalies: activeAnoms,
            ratePerKwh,
            daysPerMonth: 30,
          })
        : [],
    [activeModel, dataset.replacementOptions, bills, activeAnoms, ratePerKwh]
  );

  const simResult = useMemo(
    () =>
      activeModel
        ? computeWholeBuildingSimulation({
            appliances: activeModel.appliances,
            operatingSchedules: activeModel.operatingSchedules,
            occupancy: activeModel.occupancy,
            replacementOptions: dataset.replacementOptions,
            previousBillLabel: prevLabel,
            targetBillLabel: targetLabel,
            roomOverrides,
            globalControls,
            beeSetpointPctPerDegree,
            ratePerKwh,
            daysPerMonth: 30,
          })
        : null,
    [
      activeModel,
      dataset.replacementOptions,
      prevLabel,
      targetLabel,
      roomOverrides,
      globalControls,
      beeSetpointPctPerDegree,
      ratePerKwh,
    ]
  );

  const downloadBlob = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadMarkdown = () => {
    const md = buildAuditReportMarkdown({
      buildingName,
      locationLabel,
      dataSourceMode,
      originKind: activeModel?.origin ?? "uploaded_csv",
      gapAnalysis: activeModel?.gapAnalysis ?? null,
      investigationId,
      normalizedBills: bills,
      attribution: attr,
      anomalies: activeAnoms,
      investigationResult,
      availableActions,
      appliedActionIds,
      simResult,
      appliances: activeModel?.appliances ?? [],
      replacementOptions: dataset.replacementOptions,
      ratePerKwh,
      beeSetpointPctPerDegree,
      exhibits: activeExhibits,
    });
    downloadBlob(md, `wattwise-audit-${investigationId}.md`, "text/markdown;charset=utf-8;");
  };

  const handleDownloadJson = () => {
    const bundle = {
      investigationId,
      buildingName,
      dataSourceMode,
      originKind: activeModel?.origin ?? "uploaded_csv",
      gapAnalysis: activeModel?.gapAnalysis ?? null,
      disclaimer: MANDATORY_REPORT_DISCLAIMER,
      attribution: attr,
      anomalies: activeAnoms,
      aiCouncil: investigationResult,
      availableActions,
      appliedActionIds,
      simulation: simResult,
      exhibits: activeExhibits,
    };
    downloadBlob(
      JSON.stringify(bundle, null, 2),
      `wattwise-evidence-${investigationId}.json`,
      "application/json;charset=utf-8;"
    );
  };

  const activeAppliances = activeModel?.appliances ?? [];
  const sampleAc = activeAppliances.find((a) => a.type === "ac");
  const acOpts = dataset.replacementOptions.filter((o) => o.applianceType === "ac");
  const appliedActs = availableActions.filter((a) => appliedActionIds.includes(a.id));
  const totalInv = appliedActs.reduce((s, a) => s + a.investmentInr, 0);
  const totalMonthlySav = appliedActs.reduce((s, a) => s + a.projectedMonthlySavingsInr, 0);

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <div className="no-print">
        <TopNav />
      </div>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 md:px-6">
        {/* Export Toolbar */}
        <div className="no-print flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#404040]">
              Phase 11 · Forensic Audit Dossier
            </p>
            <h1 className="mt-0.5 font-display text-3xl font-bold uppercase tracking-tight">
              Audit Report
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-volt inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase"
            >
              <FileText className="h-4 w-4" />
              Download .MD
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase"
            >
              <Download className="h-4 w-4" />
              Evidence JSON
            </button>
          </div>
        </div>

        {/* Printable Dossier Document */}
        <article className="card-brutal-hero bg-white p-6 md:p-8 space-y-6 print-sheet">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b-[3px] border-[#0A0A0A] pb-5">
            <div>
              <span className="synthetic-stamp">
                {activeModel?.origin === "uploaded_room_csv"
                  ? "UPLOADED ROOM CSV"
                  : activeModel?.origin === "custom_builder"
                    ? "CUSTOM BUILDING MODEL"
                    : activeModel?.origin === "custom_devices_only"
                      ? "CUSTOM DEVICE INVENTORY"
                      : dataSourceMode === "hotel_demo"
                        ? "SYNTHETIC DEMO DATA"
                        : "UPLOADED BILLS"}
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold uppercase tracking-tight">
                WattWise Electricity Audit Report
              </h2>
              <p className="mt-1 font-mono text-xs text-[#404040]">
                {buildingName} · {locationLabel} · Scope: <strong>{investigationId}</strong>
              </p>
            </div>
            <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3 text-right font-mono text-xs">
              <p className="uppercase text-[#404040]">Exhibits</p>
              <p className="text-xl font-bold">{Object.keys(activeExhibits).length}</p>
              <p className="text-[10px] text-[#404040]">₹{ratePerKwh}/kWh assumed</p>
            </div>
          </header>

          {/* Mandatory Disclaimer */}
          <div className="flex items-start gap-3 border-2 border-[#0A0A0A] bg-[#FFF3C4] p-4">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#0A0A0A]" />
            <p className="font-mono text-xs font-bold leading-relaxed text-[#0A0A0A]">
              {MANDATORY_REPORT_DISCLAIMER}
            </p>
          </div>

          {/* Sections 2 & 3: Billing History & Normalization */}
          <section className="space-y-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider border-b-2 border-[#0A0A0A] pb-1">
              1–3. Building Profile, Bill History & Normalized Consumption
            </h3>
            <div className="overflow-x-auto border-2 border-[#0A0A0A]">
              <table className="w-full text-left font-mono text-xs">
                <thead className="border-b-2 border-[#0A0A0A] bg-[#F4F1EA] uppercase">
                  <tr>
                    <th className="px-3 py-2">Period</th>
                    <th className="px-3 py-2">Dates</th>
                    <th className="px-3 py-2 text-right">Days</th>
                    <th className="px-3 py-2 text-right">kWh</th>
                    <th className="px-3 py-2 text-right">kWh/Day</th>
                    <th className="px-3 py-2 text-right">Bill</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0A0A0A]/20">
                  {bills.map((b) => (
                    <tr key={b.id}>
                      <td className="px-3 py-1.5 font-bold">{b.billLabel}</td>
                      <td className="px-3 py-1.5 text-[#404040]">
                        {b.startDate} → {b.endDate}
                      </td>
                      <td className="px-3 py-1.5 text-right tabular-nums-mono">{b.billingDays}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums-mono">
                        {b.totalKwh.toLocaleString("en-IN")}
                      </td>
                      <td className="px-3 py-1.5 text-right tabular-nums-mono">{b.dailyKwh}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums-mono">
                        {formatInr(b.totalBillInr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Sections 4 & 5: Anomalies & Attribution */}
          {attr && (
            <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-4 space-y-2">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider">
                  5. Strict Rupee Attribution
                </h3>
                <div className="space-y-1 font-mono text-xs">
                  <div className="flex justify-between">
                    <span>Previous ({attr.previousBillLabel})</span>
                    <span className="font-bold">{formatInr(attr.previousBillInr)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Current ({attr.currentBillLabel})</span>
                    <span className="font-bold">{formatInr(attr.currentBillInr)}</span>
                  </div>
                  <div className="border-t border-[#0A0A0A]/30 pt-1 flex justify-between font-bold">
                    <span>Total Difference ({formatSignedPct(attr.totalBillPctChange)})</span>
                    <span>{formatInr(attr.totalBillDifferenceInr)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>+ Extended Billing Days</span>
                    <span className="inline-flex items-center gap-1">
                      {formatInr(attr.billingPeriodImpactInr)}{" "}
                      <ExhibitBadge id={attr.exhibitIds.billingPeriodImpact} />
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>+ Higher Daily Usage</span>
                    <span className="inline-flex items-center gap-1">
                      {formatInr(attr.usageIncreaseImpactInr)}{" "}
                      <ExhibitBadge id={attr.exhibitIds.usageIncreaseImpact} />
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>+ Tariff Variance</span>
                    <span>{formatInr(attr.tariffVarianceImpactInr)}</span>
                  </div>
                </div>
              </div>

              <div className="border-2 border-[#0A0A0A] bg-white p-4 space-y-2">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider">
                  4. Identified Anomalies
                </h3>
                <ul className="space-y-1.5 text-xs">
                  {activeAnoms.map((a) => (
                    <li key={a.id} className="leading-snug">
                      <span className="font-bold">{a.title}</span>
                      {a.isSubFinding && (
                        <span className="ml-1 border border-[#0A0A0A] bg-[#F4F1EA] px-1 font-mono text-[9px] uppercase">
                          Sub-finding
                        </span>
                      )}{" "}
                      {a.evidenceIds[0] && <ExhibitBadge id={a.evidenceIds[0]} />}
                      <p className="font-mono text-[10px] text-[#404040]">{a.summary}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {/* Sections 6 & 7: AI Council & Verdict */}
          <section className="space-y-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider border-b-2 border-[#0A0A0A] pb-1">
              6–7. Four-Member AI Council & Verdict
            </h3>
            {investigationResult ? (
              <div className="space-y-3">
                <p className="font-mono text-[11px] text-[#404040]">
                  Mode: <strong>{investigationResult.providerLabel}</strong> · Stripped
                  hallucinated IDs: <strong>{investigationResult.strippedCitationCount}</strong>
                </p>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {Object.values(investigationResult.agents).map((agent) => (
                    <div key={agent.agentId} className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3">
                      <p className="font-display text-xs font-bold uppercase">{agent.agentName}</p>
                      <p className="mt-1 text-xs">{agent.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-dashed border-[#0A0A0A]/50 bg-[#F4F1EA] p-3 font-mono text-xs">
                <span>AI Council has not been run yet in this browser session.</span>
                <Link href="/investigation" className="btn-secondary no-print px-3 py-1 text-[11px] uppercase">
                  Run Council →
                </Link>
              </div>
            )}
          </section>

          {/* Sections 8–12: Actions, Simulation, Comparisons & Recovery */}
          {activeModel ? (
            <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="border-2 border-[#0A0A0A] bg-white p-4 space-y-2">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider">
                  8–9 & 12. Actions & Recovery Summary
                </h3>
                {availableActions.length > 0 ? (
                  <ul className="space-y-1.5 text-xs">
                    {availableActions.map((act) => {
                      const applied = appliedActionIds.includes(act.id);
                      return (
                        <li key={act.id} className="flex items-start gap-1.5">
                          <CheckCircle2
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              applied ? "text-[#22C55E]" : "text-[#404040]/40"
                            }`}
                          />
                          <span>
                            <strong>{act.title}</strong> — Est.{" "}
                            {formatInr(act.projectedMonthlySavingsInr)}/mo (
                            {applied ? "APPLIED" : "available"})
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="font-mono text-xs text-[#404040]">
                    No automated appliance shutdown or BLDC fan actions triggered for this building model.
                  </p>
                )}
                <div className="border-t border-[#0A0A0A]/30 pt-2 font-mono text-xs">
                  Applied Investment: <strong>{formatInr(totalInv)}</strong> · Est. Monthly:{" "}
                  <strong>{formatInr(totalMonthlySav)}/mo</strong> · Payback:{" "}
                  <strong>
                    {totalInv === 0
                      ? "Immediate"
                      : totalMonthlySav > 0
                        ? `${(totalInv / totalMonthlySav).toFixed(1)} mo`
                        : "Does not recover"}
                  </strong>
                </div>
              </div>

              {simResult && (
                <div className="border-2 border-[#0A0A0A] bg-[#22C55E]/15 p-4 space-y-2">
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider">
                    11. Live Projected Savings (30d Equiv.)
                  </h3>
                  <div className="space-y-1 font-mono text-xs">
                    <div className="flex justify-between">
                      <span>Original Consumption</span>
                      <span>
                        {simResult.baselineMonthlyKwh} kWh ({formatInr(simResult.baselineMonthlyCostInr)})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Simulated Consumption</span>
                      <span className="font-bold text-[#3B82F6]">
                        {simResult.simulatedMonthlyKwh} kWh ({formatInr(simResult.simulatedMonthlyCostInr)})
                      </span>
                    </div>
                    <div className="border-t border-[#0A0A0A]/30 pt-1 flex justify-between text-sm font-bold">
                      <span>Est. Monthly Savings</span>
                      <span>{formatInr(simResult.projectedMonthlySavingsInr)}/mo</span>
                    </div>
                    <div className="flex justify-between font-bold">
                      <span>Est. Annual Savings</span>
                      <span>{formatInr(simResult.projectedAnnualSavingsInr)}/yr</span>
                    </div>
                  </div>
                </div>
              )}
            </section>
          ) : (
            <section className="border-2 border-dashed border-[#0A0A0A]/60 bg-[#F4F1EA] p-4 font-mono text-xs">
              <strong>8–12. Building-Level Bills Mode:</strong> No custom building or room submeter CSV is configured yet, so room/appliance savings projections are omitted rather than showing demo hotel appliances.{" "}
              <Link href="/digital-twin" className="no-print font-bold underline">
                Configure Building / Upload Room CSV →
              </Link>
            </section>
          )}

          {/* Section 10: AC Comparison snapshot */}
          {sampleAc && acOpts.length > 0 && (
            <section className="space-y-2">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider border-b-2 border-[#0A0A0A] pb-1">
                10. Appliance Comparison Snapshot (AC · Synthetic Specs, 8 hrs/day)
              </h3>
              <div className="overflow-x-auto border-2 border-[#0A0A0A]">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="border-b-2 border-[#0A0A0A] bg-[#F4F1EA] uppercase">
                    <tr>
                      <th className="px-3 py-1.5">Option</th>
                      <th className="px-3 py-1.5 text-right">Power</th>
                      <th className="px-3 py-1.5 text-right">kWh/mo</th>
                      <th className="px-3 py-1.5 text-right">Est. Savings/mo</th>
                      <th className="px-3 py-1.5 text-right">Investment</th>
                      <th className="px-3 py-1.5 text-right">Payback</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0A0A0A]/20">
                    {acOpts.map((opt) => {
                      const cmp = compareApplianceAlternative(sampleAc, 8, opt, ratePerKwh, 30);
                      return (
                        <tr key={opt.id}>
                          <td className="px-3 py-1.5 font-bold">
                            {opt.brand} {opt.energyRating}
                          </td>
                          <td className="px-3 py-1.5 text-right">{opt.avgOperatingPowerWatts}W</td>
                          <td className="px-3 py-1.5 text-right">{cmp.alternative.monthlyKwh}</td>
                          <td className="px-3 py-1.5 text-right font-bold">
                            {formatInr(cmp.projectedMonthlyCostSavingsInr)}
                          </td>
                          <td className="px-3 py-1.5 text-right">
                            {formatInr(opt.estimatedInvestmentInr)}
                          </td>
                          <td className="px-3 py-1.5 text-right">
                            {cmp.paybackMonths !== null ? `${cmp.paybackMonths} mo` : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Section 13: Assumptions & BEE */}
          <footer className="border-t-2 border-[#0A0A0A] pt-4 space-y-1 font-mono text-[11px] text-[#404040]">
            <p>
              <strong>13. Assumptions & Research Anchor:</strong> BEE Energy Efficiency in
              Buildings (https://beeindia.gov.in/show_content.php?level=1&lid=5&ls_id=111). Setpoint
              savings (~{beeSetpointPctPerDegree}%/°C) and ₹{ratePerKwh}/kWh tariff are editable
              assumptions.
            </p>
            <p>
              Monthly bills cannot independently establish equipment defects; physical inspection by
              a qualified professional is recommended.
            </p>
          </footer>
        </article>
      </main>

      <div className="no-print">
        <EvidenceDrawer />
      </div>
    </div>
  );
}

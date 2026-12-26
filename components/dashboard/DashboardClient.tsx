"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Upload,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";
import { TopNav } from "@/components/ui/TopNav";
import { EvidenceDrawer } from "@/components/ui/EvidenceDrawer";
import { ExhibitBadge } from "@/components/ui/ExhibitBadge";
import { KpiGrid } from "./KpiGrid";
import { DashboardCharts } from "./DashboardCharts";
import { TariffBreakdownPanel } from "./TariffBreakdownPanel";
import { CsvUploadModal } from "./CsvUploadModal";
import { useInvestigationStore } from "@/store/investigationStore";
import { useSimulationStore } from "@/store/simulationStore";
import { formatInr } from "@/lib/calculations/format";
import type { SerializableHotelDataset } from "@/lib/calculations/client-engine";
import type {
  AttributionResult,
  DetectedAnomaly,
  ExhibitMap,
  NormalizedBillRecord,
  ReconciliationSummary,
  TariffBreakdown,
} from "@/types";

interface DashboardClientProps {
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

export function DashboardClient({ initialData }: DashboardClientProps) {
  const searchParams = useSearchParams();
  const [uploadOpen, setUploadOpen] = useState(false);

  const hydrateFromServer = useInvestigationStore((s) => s.hydrateFromServer);
  const hydrated = useInvestigationStore((s) => s.hydrated);
  const dataSourceMode = useInvestigationStore((s) => s.dataSourceMode);
  const uploadedFileName = useInvestigationStore((s) => s.uploadedFileName);
  const originalHotelDataset = useInvestigationStore((s) => s.originalHotelDataset);
  const normalizedBills = useInvestigationStore((s) => s.normalizedBills);
  const attribution = useInvestigationStore((s) => s.attribution);
  const anomalies = useInvestigationStore((s) => s.anomalies);
  const reconciliation = useInvestigationStore((s) => s.reconciliation);
  const resetToHotelDemo = useInvestigationStore((s) => s.resetToHotelDemo);
  const customBuilding = useSimulationStore((s) => s.customBuilding);

  useEffect(() => {
    hydrateFromServer(initialData);
  }, [hydrateFromServer, initialData]);

  useEffect(() => {
    if (searchParams.get("upload") === "1") {
      setUploadOpen(true);
    }
  }, [searchParams]);

  // Fall back to server props on initial SSR/hydration frame to avoid empty flash
  const bills = hydrated ? normalizedBills : initialData.normalizedBills;
  const attr = hydrated ? attribution : initialData.attribution;
  const activeAnomalies = hydrated ? anomalies : initialData.anomalies;
  const recon = hydrated ? reconciliation : initialData.reconciliation;
  const dataset = originalHotelDataset ?? initialData.dataset;
  const isHotelDemo = dataSourceMode === "hotel_demo";

  const currentBill = bills[bills.length - 1];
  const previousBill = bills.length >= 2 ? bills[bills.length - 2] : undefined;

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <TopNav />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 md:px-6">
        {/* Header Row */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#404040]">
              {isHotelDemo
                ? `${dataset.building.name} · ${dataset.building.location.city}, ${dataset.building.location.state}`
                : uploadedFileName
                  ? `Uploaded Electricity Bills · ${uploadedFileName}`
                  : "Uploaded Electricity Bills"}
            </p>
            <h1 className="mt-0.5 font-display text-3xl font-bold uppercase tracking-tight">
              Overview Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isHotelDemo && (
              <button
                type="button"
                onClick={resetToHotelDemo}
                className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Hotel Demo
              </button>
            )}
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload CSV / Scan Bill
            </button>
          </div>
        </div>

        {/* Reconciliation Status / Building-Level Fallback Bar */}
        {isHotelDemo && recon ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-[#0A0A0A] bg-white px-4 py-2 font-mono text-xs shadow-[3px_3px_0px_#0A0A0A]">
            <div className="flex flex-wrap items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
              <span className="font-bold uppercase">
                {recon.allMonthsReconciled
                  ? "All 6 Months Reconciled (0 kWh drift)"
                  : "Reconciliation Check Warning"}
              </span>
              <span className="border border-[#0A0A0A] bg-[#FACC15] px-1.5 py-0.5 text-[10px] font-bold uppercase">
                Modelled Room-Level Estimates (Synthetic)
              </span>
              <span className="text-[#404040]">
                ({dataset.rooms.length} rooms · {dataset.appliances.length} appliances ·{" "}
                {dataset.hourlyConsumption.length.toLocaleString("en-IN")} hourly records)
              </span>
            </div>
            <span className="text-[#404040]">Click any [E#] badge to inspect raw evidence</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-[#0A0A0A] bg-[#FFF3C4] px-4 py-2 font-mono text-xs shadow-[3px_3px_0px_#0A0A0A]">
            <span className="font-bold uppercase">
              {customBuilding
                ? `Building-Level Bills + ${customBuilding.originKind === "uploaded_room_csv" ? "Uploaded Room CSV" : "Custom Building"} (${customBuilding.building.name})`
                : "Building-Level View Only — Uploaded bills have no room-level or submeter data"}
            </span>
            <Link
              href="/digital-twin"
              className="font-bold uppercase underline decoration-2 hover:text-[#3B82F6]"
            >
              {customBuilding ? "Open 3D Twin →" : "Configure Building / Room CSV →"}
            </Link>
          </div>
        )}

        {!isHotelDemo && bills.length === 1 && (
          <div className="card-brutal flex flex-wrap items-center justify-between gap-3 border-t-[6px] border-t-[#3B82F6] bg-white p-4">
            <div className="font-mono text-xs">
              <p className="font-display text-sm font-bold uppercase">
                Single Billing Period Loaded ({currentBill?.billLabel})
              </p>
              <p className="mt-1 text-[#404040]">
                Scan or upload a second billing period to unlock period-over-period Rupee Attribution and anomaly detection.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="btn-volt inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <Upload className="h-3.5 w-3.5" />
              Add Another Period
            </button>
          </div>
        )}

        {/* Prominent Anomaly Alert Card */}
        {attr && attr.totalBillDifferenceInr > 0 && (
          <section className="card-brutal-hero overflow-hidden bg-[#FFF3C4]">
            <div className="flex items-center justify-between border-b-2 border-[#0A0A0A] bg-[#FF4D4D] px-5 py-2.5 text-[#0A0A0A]">
              <div className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider">
                <AlertTriangle className="h-4 w-4" />
                Unusual Electricity Consumption Detected
              </div>
              <span className="border-2 border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[11px] font-bold">
                {activeAnomalies.length} FLAGS
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="max-w-3xl space-y-2">
                <p className="text-base font-semibold leading-snug text-[#0A0A0A]">
                  Your electricity bill increased by{" "}
                  <span className="tabular-nums-mono font-bold underline decoration-2">
                    {formatInr(attr.totalBillDifferenceInr)}
                  </span>{" "}
                  <ExhibitBadge id={attr.exhibitIds.totalDifference} />. An extended billing period
                  explains{" "}
                  <span className="tabular-nums-mono font-bold">
                    {formatInr(attr.billingPeriodImpactInr)}
                  </span>{" "}
                  <ExhibitBadge id={attr.exhibitIds.billingPeriodImpact} />. Investigate the
                  remaining{" "}
                  <span className="tabular-nums-mono font-bold">
                    {formatInr(attr.usageIncreaseImpactInr)}
                  </span>{" "}
                  higher daily usage <ExhibitBadge id={attr.exhibitIds.usageIncreaseImpact} />.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {activeAnomalies.map((anom) => (
                    <span
                      key={anom.id}
                      className="inline-flex items-center gap-1.5 border-2 border-[#0A0A0A] bg-white px-2 py-1 font-mono text-[11px] font-bold"
                    >
                      <span
                        className={`inline-block h-2 w-2 border border-[#0A0A0A] ${
                          anom.severity === "critical" ? "bg-[#FF4D4D]" : "bg-[#FB923C]"
                        }`}
                      />
                      {anom.isSubFinding && (
                        <span className="border border-[#0A0A0A] bg-[#F4F1EA] px-1 text-[9px] uppercase text-[#404040]">
                          Sub-finding
                        </span>
                      )}
                      {anom.title}
                      {anom.evidenceIds[0] && <ExhibitBadge id={anom.evidenceIds[0]} />}
                    </span>
                  ))}
                </div>
                <p className="font-mono text-[11px] text-[#404040]">
                  Strict attribution: {formatInr(attr.totalBillDifferenceInr)} = {formatInr(attr.billingPeriodImpactInr)} (billing days) + {formatInr(attr.usageIncreaseImpactInr)} (daily usage). Sub-findings explain the daily-usage slice and are never added on top of {formatInr(attr.totalBillDifferenceInr)}.
                </p>
              </div>

              <Link
                href="/investigation"
                className="btn-volt inline-flex items-center gap-2 px-5 py-3 text-sm"
              >
                Investigate Increase
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>
        )}

        {/* 6 KPI Cards */}
        {currentBill && (
          <KpiGrid
            currentBill={currentBill}
            previousBill={previousBill}
            attribution={attr}
          />
        )}

        {/* Configurable Tariff Breakdown */}
        <TariffBreakdownPanel />

        {/* 5 Neubrutalist Charts */}
        <DashboardCharts
          normalizedBills={bills}
          attribution={attr}
          hourlyConsumption={dataset.hourlyConsumption}
          appliances={dataset.appliances}
          operatingSchedules={dataset.operatingSchedules}
          isHotelDemo={isHotelDemo}
        />

        {/* Historical Bills & Normalization Ledger */}
        <section className="card-brutal overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0A0A0A] bg-white px-5 py-3">
            <h2 className="font-display text-sm font-bold uppercase tracking-tight">
              Billing History & Normalization Ledger
            </h2>
            <span className="font-mono text-[11px] text-[#404040]">
              Formula: daily kWh = total kWh ÷ billing days
            </span>
          </div>
          <div className="overflow-x-auto bg-white">
            <table className="w-full text-left font-mono text-xs">
              <thead className="border-b-2 border-[#0A0A0A] bg-[#F4F1EA] uppercase">
                <tr>
                  <th className="px-4 py-2.5">Period</th>
                  <th className="px-4 py-2.5">Dates</th>
                  <th className="px-4 py-2.5 text-right">Days</th>
                  <th className="px-4 py-2.5 text-right">Total kWh</th>
                  <th className="px-4 py-2.5 text-right">kWh / Day</th>
                  <th className="px-4 py-2.5 text-right">Total Bill</th>
                  <th className="px-4 py-2.5 text-right">Daily Cost</th>
                  <th className="px-4 py-2.5 text-center">Exhibit</th>
                </tr>
              </thead>
              <tbody>
                {bills.map((b, idx) => {
                  const isCurrent = idx === bills.length - 1;
                  return (
                    <tr
                      key={b.id}
                      className={`border-b border-[#0A0A0A]/20 last:border-b-0 ${
                        isCurrent ? "bg-[#FFF3C4] font-bold" : "hover:bg-[#F4F1EA]/60"
                      }`}
                    >
                      <td className="px-4 py-2.5">{b.billLabel}</td>
                      <td className="px-4 py-2.5 text-[#404040]">
                        {b.startDate} → {b.endDate}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums-mono">{b.billingDays}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums-mono">
                        {b.totalKwh.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums-mono">{b.dailyKwh}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums-mono">
                        {formatInr(b.totalBillInr)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums-mono">
                        {formatInr(b.dailyCostInr, 2)}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <ExhibitBadge id={`E${idx + 1}`} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="pb-6 font-mono text-xs text-[#404040]">
          {isHotelDemo ? dataset.building.disclaimer : "Uploaded bill CSV — whole-building records only."}
        </footer>
      </main>

      <CsvUploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
      <EvidenceDrawer />
    </div>
  );
}

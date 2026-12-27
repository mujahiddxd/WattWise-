"use client";

import { useEffect, useRef, useState } from "react";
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
import { QuickBillAnswer } from "./QuickBillAnswer";
import { useInvestigationStore } from "@/store/investigationStore";
import { useSimulationStore } from "@/store/simulationStore";
import { useLanguageStore } from "@/store/languageStore";
import { APP_STRINGS } from "@/lib/i18n/strings";
import { PAGE_STRINGS } from "@/lib/i18n/page-strings";
import { formatInr } from "@/lib/calculations/format";
import type { HotelPageInitialData } from "@/lib/hooks/useActiveInvestigationModel";

interface DashboardClientProps {
  initialData: HotelPageInitialData;
}

export function DashboardClient({ initialData }: DashboardClientProps) {
  const searchParams = useSearchParams();
  const [uploadOpen, setUploadOpen] = useState(false);
  const lang = useLanguageStore((s) => s.lang);
  const t = APP_STRINGS[lang].dashboard;
  const pd = PAGE_STRINGS[lang].dashboard;
  const [sampleStep, setSampleStep] = useState<
    "closed" | "csv" | "loading" | "passbook"
  >("closed");
  const [demoPath, setDemoPath] = useState<"normal" | "smart">("smart");

  const hydrateFromServer = useInvestigationStore((s) => s.hydrateFromServer);
  const hydrated = useInvestigationStore((s) => s.hydrated);
  const dataSourceMode = useInvestigationStore((s) => s.dataSourceMode);
  const uploadedFileName = useInvestigationStore((s) => s.uploadedFileName);
  const originalHotelDataset = useInvestigationStore((s) => s.originalHotelDataset);
  const normalizedBills = useInvestigationStore((s) => s.normalizedBills);
  const attribution = useInvestigationStore((s) => s.attribution);
  const anomalies = useInvestigationStore((s) => s.anomalies);
  const exhibits = useInvestigationStore((s) => s.exhibits);
  const reconciliation = useInvestigationStore((s) => s.reconciliation);
  const resetToHotelDemo = useInvestigationStore((s) => s.resetToHotelDemo);
  const applyUploadedBills = useInvestigationStore((s) => s.applyUploadedBills);
  const customBuilding = useSimulationStore((s) => s.customBuilding);
  const appliedSampleRef = useRef(false);

  useEffect(() => {
    hydrateFromServer(initialData);
  }, [hydrateFromServer, initialData]);

  useEffect(() => {
    if (searchParams.get("upload") === "1") {
      setUploadOpen(true);
    }
    if (searchParams.get("sample") === "1" && !appliedSampleRef.current) {
      appliedSampleRef.current = true;
      setSampleStep("csv");
    }
  }, [searchParams]);

  useEffect(() => {
    if (sampleStep !== "loading") return;
    const timer = window.setTimeout(() => {
      setSampleStep("passbook");
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [sampleStep]);

  // Fall back to server props on initial SSR/hydration frame to avoid empty flash
  const bills = hydrated ? normalizedBills : initialData.normalizedBills;
  const attr = hydrated ? attribution : initialData.attribution;
  const activeAnomalies = hydrated ? anomalies : initialData.anomalies;
  const activeExhibits = hydrated ? exhibits : initialData.exhibits;
  const recon = hydrated ? reconciliation : initialData.reconciliation;
  const dataset = originalHotelDataset ?? initialData.dataset;
  const isHotelDemo = dataSourceMode === "hotel_demo";

  const currentBill = bills[bills.length - 1];
  const previousBill = bills.length >= 2 ? bills[bills.length - 2] : undefined;

  if (sampleStep !== "closed") {
    const csvPreviewLines = [
      "bill_label,billing_days,total_kwh,total_bill_inr,meter_readings",
      ...initialData.dataset.bills.slice(0, 4).map(
        (b) =>
          `${b.billLabel},${b.billingDays},${b.totalKwh},${b.totalBillInr},${
            b.previousReadingKwh ?? ""
          }->${b.currentReadingKwh ?? ""}`
      ),
      "...",
    ].join("\n");

    const fullSampleCsv = [
      "bill_label,start_date,end_date,billing_days,total_kwh,total_bill_inr,consumer_number,meter_id,previous_reading_kwh,current_reading_kwh,sanctioned_load_kw,max_demand_kw",
      ...initialData.dataset.bills.map((b) =>
        [
          b.billLabel,
          b.startDate,
          b.endDate,
          b.billingDays,
          b.totalKwh,
          b.totalBillInr,
          b.consumerNumber ?? "",
          b.meterId ?? "",
          b.previousReadingKwh ?? "",
          b.currentReadingKwh ?? "",
          b.sanctionedLoadKw ?? "",
          b.maxDemandKw ?? "",
        ].join(",")
      ),
    ].join("\n");

    const hi = lang === "hi";
    return (
      <div className="min-h-screen bg-canvas text-ink-primary">
        <TopNav />
        <main className="mx-auto flex max-w-3xl flex-col justify-center gap-5 px-4 py-10 md:px-6">
          {/* 3-Step Flow Indicator */}
          <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-xs font-bold uppercase">
            <span
              className={`rounded-full border-2 border-[#0A0A0A] px-3 py-1 ${
                sampleStep === "csv" ? "bg-[#FACC15]" : "bg-[#22C55E]"
              }`}
            >
              1. Attach Bill CSV
            </span>
            <span>→</span>
            <span
              className={`rounded-full border-2 border-[#0A0A0A] px-3 py-1 ${
                sampleStep === "passbook" ? "bg-[#FACC15]" : "bg-white"
              }`}
            >
              2. Review 6-Month Passbook
            </span>
            <span>→</span>
            <span className="rounded-full border-2 border-[#0A0A0A] bg-white px-3 py-1 opacity-70">
              3. Quick Answer
            </span>
          </div>

          {sampleStep === "csv" ? (
            <div className="card-brutal-hero overflow-hidden bg-white">
              <div className="flex items-center justify-between border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase text-[#0A0A0A]/80">
                    {hi ? "चरण 1 / 2 · सैंपल होटल डेमो" : "Step 1 of 2 · Sample Hotel Demo"}
                  </p>
                  <h1 className="font-display text-xl font-bold uppercase tracking-tight text-[#0A0A0A]">
                    {hi ? "होटल बिजली बिल CSV जोड़ें" : "Add Hotel Electricity Bill CSV"}
                  </h1>
                </div>
                <a
                  href={`data:text/csv;charset=utf-8,${encodeURIComponent(fullSampleCsv)}`}
                  download="sample-hotel-6m-bills.csv"
                  className="btn-secondary px-3 py-1.5 text-[11px] uppercase"
                >
                  Download CSV
                </a>
              </div>

              <div className="space-y-4 p-6">
                <p className="text-sm leading-relaxed text-[#404040]">
                  {hi
                    ? "डैशबोर्ड देखने से पहले 6 महीने के सैंपल होटल बिजली बिल CSV जोड़ें ताकि WattWise मासिक बिलों की जांच कर सके:"
                    : "We’re attaching a 6-month electricity bill CSV (March–August 2026) so WattWise can verify meter readings, billing days, and usage spikes:"}
                </p>

                <div className="space-y-3 rounded-xl border-2 border-dashed border-[#0A0A0A] bg-[#F4F1EA] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-xs font-bold text-[#0A0A0A]">
                      <Upload className="h-4 w-4" />
                      sample-hotel-6m-bills.csv
                    </span>
                    <span className="rounded-full border border-[#0A0A0A] bg-[#22C55E] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                      {hi ? "तैयार · 6 रिकॉर्ड" : "Ready · 6 Rows"}
                    </span>
                  </div>
                  <pre className="overflow-x-auto rounded-lg border border-[#0A0A0A]/25 bg-white p-3 font-mono text-[11px] leading-relaxed text-[#0A0A0A]">
                    {csvPreviewLines}
                  </pre>
                </div>

                {/* Path A vs Path B Selector */}
                <div className="space-y-2">
                  <p className="font-mono text-[11px] font-bold uppercase text-[#404040]">
                    Choose What Data You Have For This Demo:
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setDemoPath("normal")}
                      className={`rounded-xl border-2 border-[#0A0A0A] p-3 text-left transition-all ${
                        demoPath === "normal"
                          ? "bg-[#FACC15] shadow-[3px_3px_0px_#0A0A0A]"
                          : "bg-white hover:bg-[#F4F1EA]"
                      }`}
                    >
                      <p className="font-display text-xs font-bold uppercase">
                        Path A · Normal Bill Only
                      </p>
                      <p className="mt-1 text-xs text-[#404040]">
                        Monthly utility bills only → unlocks <strong>3D Action Simulator</strong>.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDemoPath("smart")}
                      className={`rounded-xl border-2 border-[#0A0A0A] p-3 text-left transition-all ${
                        demoPath === "smart"
                          ? "bg-[#22C55E] shadow-[3px_3px_0px_#0A0A0A]"
                          : "bg-white hover:bg-[#F4F1EA]"
                      }`}
                    >
                      <p className="font-display text-xs font-bold uppercase">
                        Path B · Smart Room Data
                      </p>
                      <p className="mt-1 text-xs text-[#404040]">
                        Bills + 40-room smart logs → unlocks <strong>3D Room Heat Map</strong>.
                      </p>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <Link href="/" className="btn-secondary px-4 py-2.5 text-xs uppercase">
                    {hi ? "← रद्द करें" : "← Cancel"}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      if (demoPath === "normal") {
                        applyUploadedBills(
                          initialData.dataset.bills,
                          "sample-hotel-6m-bills.csv"
                        );
                      } else {
                        resetToHotelDemo();
                      }
                      setSampleStep("loading");
                    }}
                    className="btn-volt px-5 py-2.5 text-sm"
                  >
                    {hi ? "पासबुक में CSV लोड करें →" : "Import CSV to Passbook →"}
                  </button>
                </div>
              </div>
            </div>
          ) : sampleStep === "loading" ? (
            <div className="card-brutal-hero overflow-hidden bg-white">
              <style>{`
                @keyframes wattwise-card-pop {
                  0% { opacity: 0; transform: translateY(18px) scale(0.75); }
                  70% { opacity: 1; transform: translateY(-2px) scale(1.04); }
                  100% { opacity: 1; transform: translateY(0) scale(1); }
                }
                @keyframes wattwise-aug-flash {
                  0%, 60% { background-color: #FFFFFF; }
                  80%, 100% { background-color: #FF4D4D; }
                }
                @keyframes wattwise-load-bar {
                  from { width: 10%; }
                  to { width: 100%; }
                }
              `}</style>
              <div className="flex items-center justify-between border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
                <span className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
                  Loading 6-Month Hotel Bills...
                </span>
                <span className="rounded-full border-2 border-[#0A0A0A] bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                  6 Bills
                </span>
              </div>

              <div className="space-y-5 p-6">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
                  {initialData.dataset.bills.map((b, idx) => {
                    const isAug = idx === initialData.dataset.bills.length - 1;
                    const shortMonth = b.billLabel.split(" ")[0]?.slice(0, 3) ?? b.billLabel;
                    return (
                      <div
                        key={b.id}
                        className="relative rounded-2xl border-2 border-[#0A0A0A] bg-white p-3 text-center shadow-[3px_3px_0px_#0A0A0A]"
                        style={{
                          opacity: 0,
                          animation: isAug
                            ? `wattwise-card-pop 0.35s ease-out ${idx * 150}ms forwards, wattwise-aug-flash 1.4s ease-out forwards`
                            : `wattwise-card-pop 0.35s ease-out ${idx * 150}ms forwards`,
                        }}
                      >
                        {isAug && (
                          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#0A0A0A] bg-[#FACC15] px-2 py-0.5 font-mono text-[9px] font-bold text-[#0A0A0A] animate-pulse">
                            +₹12,000 !
                          </span>
                        )}
                        <p className="font-mono text-[11px] font-bold uppercase text-[#404040]">
                          {shortMonth}
                        </p>
                        <p className="mt-1 font-display text-sm font-bold text-[#0A0A0A]">
                          {formatInr(b.totalBillInr)}
                        </p>
                        <p className="font-mono text-[10px] text-[#404040]">
                          {b.billingDays}d
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2">
                  <div className="h-2.5 w-full overflow-hidden rounded-full border-2 border-[#0A0A0A] bg-[#F4F1EA]">
                    <div
                      className="h-full bg-[#22C55E]"
                      style={{ animation: "wattwise-load-bar 1.5s ease-out forwards" }}
                    />
                  </div>
                  <p className="text-center font-mono text-xs font-bold text-[#404040]">
                    Reading 6 monthly bills · Spotted +₹12,000 jump in August!
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="card-brutal-hero overflow-hidden bg-white">
              <div className="flex items-center justify-between border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase text-[#0A0A0A]/80">
                    {hi ? "चरण 2 / 2 · सैंपल होटल डेमो" : "Step 2 of 2 · Sample Hotel Demo"}
                  </p>
                  <h1 className="font-display text-xl font-bold uppercase tracking-tight text-[#0A0A0A]">
                    {hi
                      ? "बिजली बिल पासबुक (6 महीने)"
                      : "Electricity Bill Passbook (6 Months)"}
                  </h1>
                </div>
              </div>

              <div className="space-y-5 p-6">
                <p className="text-sm leading-relaxed text-[#404040]">
                  {hi ? (
                    <>
                      <strong>sample-hotel-6m-bills.csv</strong> लोड हो गई है। ताज़ा बिल बढ़ने का कारण
                      देखने से पहले आपकी 6 महीने की पासबुक देखें:
                    </>
                  ) : (
                    <>
                      Imported <strong>sample-hotel-6m-bills.csv</strong>. Here is your 6-month
                      electricity passbook before we break down why the latest bill jumped:
                    </>
                  )}
                </p>

                <div className="overflow-x-auto border-2 border-[#0A0A0A]">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="border-b-2 border-[#0A0A0A] bg-[#F4F1EA] uppercase">
                      <tr>
                        <th className="px-3 py-2">{hi ? "महीना" : "Month"}</th>
                        <th className="px-3 py-2 text-right">{hi ? "दिन" : "Days"}</th>
                        <th className="px-3 py-2 text-right">{hi ? "मीटर रीडिंग" : "Meter Reading"}</th>
                        <th className="px-3 py-2 text-right">{hi ? "यूनिट" : "Units"}</th>
                        <th className="px-3 py-2 text-right">{hi ? "बिल" : "Bill"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {initialData.dataset.bills.map((b, idx) => {
                        const isLatest = idx === initialData.dataset.bills.length - 1;
                        return (
                          <tr
                            key={b.id}
                            className={`border-b border-[#0A0A0A]/15 last:border-b-0 ${
                              isLatest ? "bg-[#FFF3C4] font-bold" : "bg-white"
                            }`}
                          >
                            <td className="px-3 py-2">{b.billLabel}</td>
                            <td className="px-3 py-2 text-right">
                              {b.billingDays}
                              {hi ? " दिन" : "d"}
                            </td>
                            <td className="px-3 py-2 text-right text-[#404040]">
                              {b.previousReadingKwh !== undefined && b.currentReadingKwh !== undefined
                                ? `${b.previousReadingKwh.toLocaleString("en-IN")} → ${b.currentReadingKwh.toLocaleString("en-IN")}`
                                : "—"}
                            </td>
                            <td className="px-3 py-2 text-right">
                              {b.totalKwh.toLocaleString("en-IN")} kWh
                            </td>
                            <td className="px-3 py-2 text-right">
                              {formatInr(b.totalBillInr)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSampleStep("csv")}
                    className="btn-secondary px-4 py-2.5 text-xs uppercase"
                  >
                    {hi ? "← वापस" : "← Back"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSampleStep("closed")}
                    className="btn-volt px-5 py-2.5 text-sm"
                  >
                    {hi ? "डैशबोर्ड खोलें →" : "Open Overview Dashboard →"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <TopNav />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 md:px-6">
        {/* Header Row */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#404040]">
              {isHotelDemo
                ? `${pd.sampleSubtitlePrefix} · ${dataset.building.name}`
                : uploadedFileName === "sample-hotel-6m-bills.csv"
                  ? pd.sampleEnteredSubtitle
                  : uploadedFileName
                    ? `${pd.uploadedSubtitlePrefix} · ${uploadedFileName}`
                    : pd.uploadedSubtitleFallback}
            </p>
            <h1 className="mt-0.5 font-display text-3xl font-bold uppercase tracking-tight">
              {t.heading}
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
                {t.resetHotelDemo}
              </button>
            )}
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
            >
              <Upload className="h-3.5 w-3.5" />
              {t.uploadCsv}
            </button>
          </div>
        </div>

        {/* Reconciliation Status / Building-Level Fallback Bar */}
        {isHotelDemo && recon ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-[#0A0A0A] bg-white px-4 py-2 font-mono text-xs shadow-[3px_3px_0px_#0A0A0A]">
            <div className="flex flex-wrap items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
              <span className="font-bold uppercase">
                {recon.allMonthsReconciled ? pd.allReconciled : pd.reconciledWarning}
              </span>
              <span className="border border-[#0A0A0A] bg-[#FACC15] px-1.5 py-0.5 text-[10px] font-bold uppercase">
                {pd.syntheticRoomBadge}
              </span>
              <span className="text-[#404040]">
                ({dataset.rooms.length} {pd.roomsLabel} · {dataset.appliances.length}{" "}
                {pd.appliancesLabel} ·{" "}
                {dataset.hourlyConsumption.length.toLocaleString("en-IN")} {pd.hourlyLabel})
              </span>
            </div>
            <span className="text-[#404040]">{pd.clickExhibitHint}</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-[#0A0A0A] bg-[#FFF3C4] px-4 py-2 font-mono text-xs shadow-[3px_3px_0px_#0A0A0A]">
            <span className="font-bold uppercase">
              {uploadedFileName === "sample-hotel-6m-bills.csv"
                ? pd.sampleLoadedBanner
                : customBuilding
                  ? `${customBuilding.building.name} (${customBuilding.originKind === "uploaded_room_csv" ? "Room CSV" : "Custom Building"})`
                  : pd.uploadedOnlyBanner}
            </span>
            <Link
              href="/investigation"
              className="font-bold uppercase underline decoration-2 hover:text-[#3B82F6]"
            >
              {pd.describeInvestigateLink}
            </Link>
          </div>
        )}

        {!isHotelDemo && bills.length === 1 && (
          <div className="card-brutal flex flex-wrap items-center justify-between gap-3 border-t-[6px] border-t-[#3B82F6] bg-white p-4">
            <div className="font-mono text-xs">
              <p className="font-display text-sm font-bold uppercase">
                {pd.singlePeriodTitle} ({currentBill?.billLabel})
              </p>
              <p className="mt-1 text-[#404040]">{pd.singlePeriodBody}</p>
            </div>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="btn-volt inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <Upload className="h-3.5 w-3.5" />
              {pd.addAnotherPeriod}
            </button>
          </div>
        )}

        {/* Quick Answer Visual (above the fold) */}
        {attr && currentBill && previousBill && (
          <QuickBillAnswer
            currentBill={currentBill}
            previousBill={previousBill}
            attribution={attr}
          />
        )}

        {/* Collapsed Deep Analysis (KPIs, Charts, Tariff, Ledger) */}
        <details className="card-brutal bg-white">
          <summary className="cursor-pointer select-none px-5 py-3.5 font-display text-sm font-bold uppercase tracking-tight hover:bg-[#F4F1EA]">
            {pd.deepAnalysisSummary}
          </summary>
          <div className="space-y-6 border-t-2 border-[#0A0A0A] bg-[#F4F1EA]/50 p-5">
            {currentBill && (
              <KpiGrid
                currentBill={currentBill}
                previousBill={previousBill}
                attribution={attr}
              />
            )}

            <TariffBreakdownPanel />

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
                  {lang === "hi"
                    ? "बिल इतिहास और दैनिक औसत तालिका"
                    : "Billing History & Normalization Ledger"}
                </h2>
                <span className="font-mono text-[11px] text-[#404040]">
                  {lang === "hi"
                    ? "सूत्र: दैनिक kWh = कुल kWh ÷ बिल दिन"
                    : "Formula: daily kWh = total kWh ÷ billing days"}
                </span>
              </div>
              <div className="overflow-x-auto bg-white">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="border-b-2 border-[#0A0A0A] bg-[#F4F1EA] uppercase">
                    <tr>
                      <th className="px-4 py-2.5">{lang === "hi" ? "अवधि" : "Period"}</th>
                      <th className="px-4 py-2.5">{lang === "hi" ? "तारीखें" : "Dates"}</th>
                      <th className="px-4 py-2.5 text-right">{lang === "hi" ? "दिन" : "Days"}</th>
                      <th className="px-4 py-2.5 text-right">{lang === "hi" ? "रीडिंग" : "Readings"}</th>
                      <th className="px-4 py-2.5 text-right">{lang === "hi" ? "कुल kWh" : "Total kWh"}</th>
                      <th className="px-4 py-2.5 text-right">{lang === "hi" ? "kWh / दिन" : "kWh / Day"}</th>
                      <th className="px-4 py-2.5 text-right">{lang === "hi" ? "कुल बिल" : "Total Bill"}</th>
                      <th className="px-4 py-2.5 text-right">{lang === "hi" ? "दैनिक खर्च" : "Daily Cost"}</th>
                      <th className="px-4 py-2.5 text-center">{lang === "hi" ? "प्रमाण" : "Exhibit"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bills.map((b) => {
                      const isCurrent = b.id === currentBill?.id;
                      const billExhibit = Object.values(activeExhibits).find(
                        (ex) => ex.stableKey === `normalized:${b.id}`
                      );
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
                          <td className="px-4 py-2.5 text-right tabular-nums-mono text-[#404040]">
                            {b.previousReadingKwh !== undefined && b.currentReadingKwh !== undefined
                              ? `${b.previousReadingKwh.toLocaleString("en-IN")} → ${b.currentReadingKwh.toLocaleString("en-IN")}`
                              : "—"}
                          </td>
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
                            {billExhibit && <ExhibitBadge id={billExhibit.id} />}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </details>

        <footer className="pb-6 font-mono text-xs text-[#404040]">
          {isHotelDemo
            ? lang === "hi"
              ? "सिंथेटिक डेमो डेटा — सभी खपत, उपस्थिति, घंटेवार प्रोफ़ाइल और उपकरण विवरण केवल प्रदर्शन और परीक्षण के लिए तैयार किए गए हैं। ये वास्तविक मीटर रीडिंग नहीं हैं।"
              : dataset.building.disclaimer
            : lang === "hi"
              ? "अपलोड किया गया बिल CSV — केवल बिल्डिंग स्तर के रिकॉर्ड।"
              : "Uploaded bill CSV — whole-building records only."}
        </footer>
      </main>

      <CsvUploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
      <EvidenceDrawer />
    </div>
  );
}

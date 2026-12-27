"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Printer,
  FileText,
  Download,
  ShieldAlert,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Target,
  Zap,
  Lightbulb,
  Send,
} from "lucide-react";
import { TopNav } from "@/components/ui/TopNav";
import { EvidenceDrawer } from "@/components/ui/EvidenceDrawer";
import { ExhibitBadge } from "@/components/ui/ExhibitBadge";
import { ReportFindingModal } from "./ReportFindingModal";
import { useInvestigationStore } from "@/store/investigationStore";
import { compareApplianceAlternative } from "@/lib/calculations/appliance-energy";
import {
  useActiveInvestigationModel,
  type HotelPageInitialData,
} from "@/lib/hooks/useActiveInvestigationModel";
import {
  MANDATORY_REPORT_DISCLAIMER,
  buildAuditReportMarkdown,
} from "@/lib/report/build-report-markdown";
import { SUMMARY_STRINGS } from "@/lib/i18n/summary-strings";
import { APP_STRINGS } from "@/lib/i18n/strings";
import { SAVINGS_TWIN_STRINGS } from "@/lib/i18n/savings-twin-strings";
import {
  translateActionCopy,
  translateAnomalyTitle,
  translatePaybackLabel,
} from "@/lib/i18n/dynamic-labels";
import {
  BEE_BUILDINGS_URL,
  computeNextBillVerification,
  estimateCarbonImpact,
} from "@/lib/calculations/climate";
import { CLIMATE_STRINGS } from "@/lib/i18n/climate-strings";
import { useSimulationStore } from "@/store/simulationStore";
import { useLanguageStore } from "@/store/languageStore";
import { formatInr, formatSignedPct } from "@/lib/calculations/format";

interface AuditReportClientProps {
  initialData: HotelPageInitialData;
}

export function AuditReportClient({ initialData }: AuditReportClientProps) {
  const [dossierOpen, setDossierOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [exportToast, setExportToast] = useState<string | null>(null);
  const summaryLang = useLanguageStore((s) => s.lang);
  const setSummaryLang = useLanguageStore((s) => s.setLang);
  const t = SUMMARY_STRINGS[summaryLang];
  const tr = APP_STRINGS[summaryLang].report;
  const tre = SAVINGS_TWIN_STRINGS[summaryLang].reportExtra;
  const investigationResult = useInvestigationStore((s) => s.investigationResult);

  const {
    investigationId,
    dataSourceMode,
    uploadedFileName,
    dataset,
    bills,
    latestBill,
    billingCycleDays,
    activeAttribution: attr,
    activeAnomalies: activeAnoms,
    activeExhibits,
    ratePerKwh,
    activeModel,
    businessLoadCheck,
    availableActions,
    simResult,
    appliedActionIds,
    beeSetpointPctPerDegree,
  } = useActiveInvestigationModel(initialData);

  const buildingName = activeModel
    ? activeModel.building.name
    : uploadedFileName
      ? `Uploaded Bills (${uploadedFileName})`
      : "Uploaded Building Bills";
  const locationLabel = activeModel
    ? `${activeModel.building.location.city}, ${activeModel.building.location.state}`
    : "Whole-building export";

  const downloadBlob = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setExportToast(`Downloaded ${filename}`);
    window.setTimeout(() => setExportToast(null), 2600);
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
  const hasSimSavings = Boolean(simResult && simResult.projectedMonthlySavingsInr > 0);
  const hasActiveSavingsPlan = appliedActs.length > 0 || hasSimSavings;
  const effectiveMonthlySav =
    appliedActs.length > 0
      ? totalMonthlySav
      : hasSimSavings
        ? simResult!.projectedMonthlySavingsInr
        : 0;
  const totalMonthlyKwhSav =
    appliedActs.length > 0
      ? appliedActs.reduce((s, a) => s + a.estimatedMonthlyKwhReduction, 0)
      : hasSimSavings
        ? simResult!.projectedMonthlyKwhSavings
        : 0;
  const appLanguage = useInvestigationStore((s) => s.language);
  const effectiveClimateLang =
    appLanguage === "mr" || appLanguage === "ta" ? appLanguage : summaryLang;
  const emissionFactor = useSimulationStore((s) => s.emissionFactorKgPerKwh);
  const climateCopy = CLIMATE_STRINGS[effectiveClimateLang];
  const monthlyCarbon = estimateCarbonImpact(totalMonthlyKwhSav, emissionFactor);
  const annualCarbon = estimateCarbonImpact(totalMonthlyKwhSav * 12, emissionFactor);
  const latestVerification =
    bills.length >= 2
      ? computeNextBillVerification({
          baselineBill: bills[bills.length - 2],
          verificationBill: bills[bills.length - 1],
          projectedMonthlyKwhReduction: totalMonthlyKwhSav,
          emissionFactorKgPerKwh: emissionFactor,
        })
      : null;
  const paybackLabel =
    totalInv === 0
      ? translatePaybackLabel(0, summaryLang, "immediate")
      : totalMonthlySav > 0
        ? summaryLang === "hi"
          ? `${(totalInv / totalMonthlySav).toFixed(1)} माह`
          : `${(totalInv / totalMonthlySav).toFixed(1)} mo`
        : translatePaybackLabel(null, summaryLang);

  const subFindings = activeAnoms.filter((a) => a.isSubFinding);
  const summaryActions = appliedActs.length > 0 ? appliedActs : availableActions.slice(0, 3);
  const topPotentialMonthlySav = availableActions
    .slice(0, 3)
    .reduce((s, a) => s + a.projectedMonthlySavingsInr, 0);

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <div className="no-print">
        <TopNav />
      </div>

      <main className="mx-auto max-w-5xl space-y-6 px-4 pt-6 pb-28 md:px-6">
        {/* Export Toolbar */}
        <div className="no-print flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#404040]">
              {tre.stepSubtitle}
            </p>
            <h1 className="mt-0.5 font-display text-3xl font-bold uppercase tracking-tight">
              {tr.heading}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setReportModalOpen(true)}
              className="btn-secondary inline-flex items-center gap-1.5 bg-[#3B82F6] px-4 py-2.5 text-xs uppercase text-white hover:bg-[#2563EB]"
            >
              <Send className="h-4 w-4" />
              {t.reportFindingBtn}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-volt inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
            >
              <Printer className="h-4 w-4" />
              {tr.printPdf}
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase"
            >
              <FileText className="h-4 w-4" />
              {tr.downloadMd}
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase"
            >
              <Download className="h-4 w-4" />
              {tr.evidenceJson}
            </button>
          </div>
        </div>

        {/* 1-Page Executive Summary */}
        {exportToast && (
          <div
            role="status"
            className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full border-2 border-[#0A0A0A] bg-[#22C55E] px-4 py-2 font-mono text-xs font-bold text-[#0A0A0A] shadow-[4px_4px_0px_#0A0A0A]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{exportToast}</span>
          </div>
        )}
        <section className="card-brutal-hero bg-white overflow-hidden print-sheet print-avoid-break">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 fill-[#0A0A0A] text-[#0A0A0A]" />
              <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
                {t.title} · {buildingName}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="no-print flex border-2 border-[#0A0A0A] bg-white font-mono text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setSummaryLang("en");
                    useInvestigationStore.getState().setLanguage("en");
                  }}
                  className={`px-2 py-0.5 ${
                    summaryLang === "en" ? "bg-[#0A0A0A] text-[#FACC15]" : "text-[#0A0A0A]"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSummaryLang("hi");
                    useInvestigationStore.getState().setLanguage("hi");
                  }}
                  className={`border-l-2 border-[#0A0A0A] px-2 py-0.5 ${
                    summaryLang === "hi" ? "bg-[#0A0A0A] text-[#FACC15]" : "text-[#0A0A0A]"
                  }`}
                >
                  हिंदी
                </button>
              </div>
              <span className="border-2 border-[#0A0A0A] bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                {Object.keys(activeExhibits).length} {t.exhibitsLabel} · ₹{ratePerKwh}/kWh
              </span>
            </div>
          </div>

          <div className="space-y-5 p-5 md:p-6">
            {/* Mandatory Disclaimer */}
            <div className="flex items-start gap-2.5 border-2 border-[#0A0A0A] bg-[#FFF3C4] p-3">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#0A0A0A]" />
              <p className="font-mono text-[11px] font-bold leading-relaxed text-[#0A0A0A]">
                {t.disclaimer}
              </p>
            </div>

            {/* 3-Card Summary Row */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* 1. Bill Change */}
              <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-4 space-y-2">
                <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                  {t.card1Title}
                </p>
                {attr ? (
                  <>
                    <p className="font-display text-2xl font-bold text-[#0A0A0A]">
                      {attr.totalBillDifferenceInr >= 0 ? "+" : ""}
                      {formatInr(attr.totalBillDifferenceInr)}{" "}
                      <span className="font-mono text-xs text-[#404040]">
                        ({formatSignedPct(attr.totalBillPctChange)})
                      </span>
                    </p>
                    <div className="space-y-0.5 font-mono text-[11px]">
                      <p>
                        {attr.previousBillLabel}: <strong>{formatInr(attr.previousBillInr)}</strong> →{" "}
                        {attr.currentBillLabel}: <strong>{formatInr(attr.currentBillInr)}</strong>
                      </p>
                      <p className="text-[#404040]">
                        {t.daysLabel}: <strong>{formatInr(attr.billingPeriodImpactInr)}</strong> · {t.usageLabel}:{" "}
                        <strong>{formatInr(attr.usageIncreaseImpactInr)}</strong>
                        {attr.tariffVarianceImpactInr !== 0 && (
                          <>
                            {" · "}{summaryLang === "hi" ? "दर:" : "Rate:"}{" "}
                            <strong>{formatInr(attr.tariffVarianceImpactInr)}</strong>
                          </>
                        )}
                      </p>
                      {attr.fullHistorySummary && (
                        <p className="text-[10px] text-[#404040]">
                          {summaryLang === "hi"
                            ? `सभी ${attr.fullHistorySummary.totalMonthsCount} बिल: `
                            : `All ${attr.fullHistorySummary.totalMonthsCount} bills: `}
                          <strong>{attr.fullHistorySummary.totalKwhAllBills.toLocaleString("en-IN")} kWh</strong>{" "}
                          @ <strong>₹{attr.fullHistorySummary.weightedMeterRatePerKwh.toFixed(2)}/kWh</strong>
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="font-mono text-xs text-[#404040]">
                    {latestBill
                      ? `${latestBill.billLabel}: ${formatInr(latestBill.totalBillInr)} (${latestBill.dailyKwh} kWh/day)`
                      : t.singlePeriod}
                  </p>
                )}
              </div>

              {/* 2. Key Findings & Clues */}
              <div className="border-2 border-[#0A0A0A] bg-white p-4 space-y-2">
                <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                  {t.card2Title}
                </p>
                <p className="text-xs font-semibold leading-relaxed text-[#0A0A0A]">
                  {investigationResult &&
                  (summaryLang === appLanguage || summaryLang === "en")
                    ? investigationResult.agents.auditor.summary
                    : attr
                      ? t.billChangeExplained(
                          formatInr(attr.billingPeriodImpactInr),
                          formatInr(attr.usageIncreaseImpactInr)
                        )
                      : t.noSecondPeriod}
                </p>
                {subFindings.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {subFindings.map((sf) => (
                      <span
                        key={sf.id}
                        className="border border-[#0A0A0A] bg-[#FFF3C4] px-1.5 py-0.5 font-mono text-[10px] font-bold"
                      >
                        {translateAnomalyTitle(sf.type, sf.title, summaryLang)}
                      </span>
                    ))}
                  </div>
                )}
                {businessLoadCheck.items.length > 0 && (
                  <p className="font-mono text-[10px] text-[#404040]">
                    {t.enteredAppliancesExplain(
                      businessLoadCheck.explainedPct,
                      businessLoadCheck.perUnitActualWattsAvg
                    )}
                  </p>
                )}
              </div>

              {/* 3. Savings Plan Impact */}
              <div className="border-2 border-[#0A0A0A] bg-[#22C55E]/15 p-4 space-y-2">
                <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                  {t.card3Title}
                </p>
                {hasActiveSavingsPlan ? (
                  <>
                    <p className="font-display text-2xl font-bold text-[#0A0A0A]">
                      {formatInr(effectiveMonthlySav)}
                      <span className="font-mono text-xs font-bold text-[#404040]">
                        {t.perMonthEst}
                      </span>
                    </p>
                    <p className="font-mono text-[11px] text-[#0A0A0A]">
                      {appliedActs.length} {t.actionsInPlan} · {t.costLabel}{" "}
                      <strong>{formatInr(totalInv)}</strong> · {t.paybackLabel}{" "}
                      <strong>{paybackLabel}</strong>
                    </p>
                    {totalMonthlyKwhSav > 0 && (
                      <p className="font-mono text-[10px] font-bold text-[#166534]">
                        {climateCopy.reportCo2Line(
                          monthlyCarbon.kgCo2,
                          annualCarbon.tonnesCo2,
                          emissionFactor
                        )}
                      </p>
                    )}
                    {latestVerification && latestVerification.status === "reduced" && (
                      <p className="font-mono text-[10px] text-[#404040]">
                        {climateCopy.reportVerifiedLine(
                          latestVerification.baselineBillLabel,
                          latestVerification.verificationBillLabel,
                          latestVerification.measuredDeltaPct
                        )}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="font-mono text-xs text-[#404040]">
                    {topPotentialMonthlySav > 0
                      ? summaryLang === "hi"
                        ? `शीर्ष सुझावों से अनुमानित ${formatInr(topPotentialMonthlySav)}/माह तक की बचत संभव। `
                        : `Up to ${formatInr(topPotentialMonthlySav)}/mo potential across top recommendations. `
                      : `${t.noActionsSelected} `}
                    <Link href="/savings" className="no-print font-bold underline">
                      {t.openSavingsLab}
                    </Link>
                    .
                  </p>
                )}
              </div>
            </div>

            {/* Action Checklist Snapshot */}
            {summaryActions.length > 0 && (
              <div className="border-2 border-[#0A0A0A] bg-[#FFFDF7] p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider">
                    <Target className="h-3.5 w-3.5" />
                    {appliedActs.length > 0 ? t.selectedActionsTitle : t.topActionsTitle}
                  </span>
                  <div className="no-print flex flex-wrap gap-2">
                    {!investigationResult && (
                      <Link
                        href="/investigation"
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase underline"
                      >
                        <Lightbulb className="h-3 w-3" />
                        {t.runAiCheck}
                      </Link>
                    )}
                    <Link
                      href="/savings"
                      className="font-mono text-[11px] font-bold uppercase underline"
                    >
                      {t.editSavingsPlan}
                    </Link>
                  </div>
                </div>
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {summaryActions.map((act) => {
                    const isApplied = appliedActionIds.includes(act.id);
                    return (
                      <li
                        key={act.id}
                        className="flex items-start justify-between gap-2 border border-[#0A0A0A]/25 bg-white px-3 py-2 text-xs"
                      >
                        <span className="flex items-start gap-1.5">
                          <CheckCircle2
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              isApplied ? "text-[#22C55E]" : "text-[#404040]/40"
                            }`}
                          />
                          <span className="font-semibold">
                            {translateActionCopy(act, summaryLang).title}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-[11px] font-bold text-[#22C55E]">
                          +{formatInr(act.projectedMonthlySavingsInr)}/mo
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Toggle Button for Full 13-Section Dossier */}
        <div className="no-print">
          <button
            type="button"
            onClick={() => setDossierOpen((v) => !v)}
            aria-expanded={dossierOpen}
            className="card-brutal flex w-full items-center justify-between bg-white px-5 py-3.5 text-left hover:bg-[#F4F1EA]"
          >
            <span className="font-display text-sm font-bold uppercase tracking-tight">
              {t.toggleDossier}
            </span>
            {dossierOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </button>
        </div>

        {/* Full 13-Section Printable Dossier (Collapsed on screen, always included when printing) */}
        <article
          className={`${
            dossierOpen ? "block" : "hidden print:block"
          } card-brutal-hero bg-white p-6 md:p-8 space-y-6 print-sheet`}
        >
          <header className="flex flex-wrap items-start justify-between gap-4 border-b-[3px] border-[#0A0A0A] pb-5">
            <div>
              <span className="synthetic-stamp">
                {activeModel?.origin === "uploaded_room_csv"
                  ? summaryLang === "hi"
                    ? "अपलोड किया गया कमरा CSV"
                    : "UPLOADED ROOM CSV"
                  : activeModel?.origin === "custom_builder"
                    ? summaryLang === "hi"
                      ? "कस्टम भवन मॉडल"
                      : "CUSTOM BUILDING MODEL"
                    : activeModel?.origin === "custom_devices_only"
                      ? summaryLang === "hi"
                        ? "कस्टम उपकरण सूची"
                        : "CUSTOM DEVICE INVENTORY"
                      : dataSourceMode === "hotel_demo"
                        ? summaryLang === "hi"
                          ? "सिंथेटिक डेमो डेटा"
                          : "SYNTHETIC DEMO DATA"
                        : summaryLang === "hi"
                          ? "अपलोड किए गए बिल"
                          : "UPLOADED BILLS"}
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold uppercase tracking-tight">
                {summaryLang === "hi"
                  ? "पूर्ण फ़ॉरेंसिक ऑडिट दस्तावेज़"
                  : "Full Forensic Audit Dossier"}
              </h2>
              <p className="mt-1 font-mono text-xs text-[#404040]">
                {buildingName} · {locationLabel} · {summaryLang === "hi" ? "दायरा:" : "Scope:"} <strong>{investigationId}</strong>
              </p>
            </div>
            <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3 text-right font-mono text-xs">
              <p className="uppercase text-[#404040]">{summaryLang === "hi" ? "प्रमाण" : "Exhibits"}</p>
              <p className="text-xl font-bold">{Object.keys(activeExhibits).length}</p>
              <p className="text-[10px] text-[#404040]">
                ₹{ratePerKwh}/kWh {summaryLang === "hi" ? "अनुमानित" : "assumed"}
              </p>
            </div>
          </header>

          {/* Sections 1–3: Billing History & Normalization */}
          <section className="space-y-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider border-b-2 border-[#0A0A0A] pb-1">
              {summaryLang === "hi"
                ? "1–3. भवन विवरण, बिल इतिहास और दैनिक औसत खपत"
                : "1–3. Building Profile, Bill History & Normalized Consumption"}
            </h3>
            <div className="overflow-x-auto border-2 border-[#0A0A0A]">
              <table className="w-full text-left font-mono text-xs">
                <thead className="border-b-2 border-[#0A0A0A] bg-[#F4F1EA] uppercase">
                  <tr>
                    <th className="px-3 py-2">{summaryLang === "hi" ? "अवधि" : "Period"}</th>
                    <th className="px-3 py-2">{summaryLang === "hi" ? "तारीखें" : "Dates"}</th>
                    <th className="px-3 py-2 text-right">{summaryLang === "hi" ? "दिन" : "Days"}</th>
                    <th className="px-3 py-2 text-right">kWh</th>
                    <th className="px-3 py-2 text-right">{summaryLang === "hi" ? "kWh/दिन" : "kWh/Day"}</th>
                    <th className="px-3 py-2 text-right">{summaryLang === "hi" ? "दर/kWh" : "Rate/kWh"}</th>
                    <th className="px-3 py-2 text-right">{summaryLang === "hi" ? "बिल" : "Bill"}</th>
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
                        ₹{b.effectiveRatePerKwh.toFixed(2)}
                      </td>
                      <td className="px-3 py-1.5 text-right tabular-nums-mono">
                        {formatInr(b.totalBillInr)}
                      </td>
                    </tr>
                  ))}
                  {attr?.fullHistorySummary && (
                    <tr className="border-t-2 border-[#0A0A0A] bg-[#F4F1EA] font-bold">
                      <td className="px-3 py-2" colSpan={2}>
                        {summaryLang === "hi"
                          ? `सभी ${attr.fullHistorySummary.totalMonthsCount} बिल संयुक्त (पिछले ${attr.fullHistorySummary.previousMonthsCount} माह औसत: ${attr.fullHistorySummary.previousMonthsAvgDailyKwh} kWh/दिन)`
                          : `All ${attr.fullHistorySummary.totalMonthsCount} Bills Combined (Prior ${attr.fullHistorySummary.previousMonthsCount}-mo avg: ${attr.fullHistorySummary.previousMonthsAvgDailyKwh} kWh/d)`}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums-mono">
                        {attr.fullHistorySummary.totalDaysCovered}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums-mono">
                        {attr.fullHistorySummary.totalKwhAllBills.toLocaleString("en-IN")}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums-mono">
                        {Number(
                          (
                            attr.fullHistorySummary.totalKwhAllBills /
                            Math.max(1, attr.fullHistorySummary.totalDaysCovered)
                          ).toFixed(2)
                        )}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums-mono">
                        ₹{attr.fullHistorySummary.weightedMeterRatePerKwh.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums-mono">
                        {formatInr(attr.fullHistorySummary.totalBillInrAllBills)}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Sections 4 & 5: Anomalies & Attribution */}
          {attr && (
            <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-4 space-y-2">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider">
                  {summaryLang === "hi" ? "5. सटीक रुपया बंटवारा" : "5. Strict Rupee Attribution"}
                </h3>
                <div className="space-y-1 font-mono text-xs">
                  <div className="flex justify-between">
                    <span>{summaryLang === "hi" ? "पिछला" : "Previous"} ({attr.previousBillLabel})</span>
                    <span className="font-bold">{formatInr(attr.previousBillInr)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{summaryLang === "hi" ? "मौजूदा" : "Current"} ({attr.currentBillLabel})</span>
                    <span className="font-bold">{formatInr(attr.currentBillInr)}</span>
                  </div>
                  <div className="border-t border-[#0A0A0A]/30 pt-1 flex justify-between font-bold">
                    <span>{summaryLang === "hi" ? "कुल अंतर" : "Total Difference"} ({formatSignedPct(attr.totalBillPctChange)})</span>
                    <span>{formatInr(attr.totalBillDifferenceInr)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{summaryLang === "hi" ? "+ अतिरिक्त बिल दिन" : "+ Extended Billing Days"}</span>
                    <span className="inline-flex items-center gap-1">
                      {formatInr(attr.billingPeriodImpactInr)}{" "}
                      <ExhibitBadge id={attr.exhibitIds.billingPeriodImpact} />
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{summaryLang === "hi" ? "+ अधिक दैनिक खपत" : "+ Higher Daily Usage"}</span>
                    <span className="inline-flex items-center gap-1">
                      {formatInr(attr.usageIncreaseImpactInr)}{" "}
                      <ExhibitBadge id={attr.exhibitIds.usageIncreaseImpact} />
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{summaryLang === "hi" ? "+ दर अंतर" : "+ Tariff Variance"}</span>
                    <span>{formatInr(attr.tariffVarianceImpactInr)}</span>
                  </div>
                </div>
              </div>

              <div className="border-2 border-[#0A0A0A] bg-white p-4 space-y-2">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider">
                  {summaryLang === "hi" ? "4. पहचानी गई गड़बड़ियाँ" : "4. Identified Anomalies"}
                </h3>
                <ul className="space-y-1.5 text-xs">
                  {activeAnoms.map((a) => (
                    <li key={a.id} className="leading-snug">
                      <span className="font-bold">
                        {translateAnomalyTitle(a.type, a.title, summaryLang)}
                      </span>
                      {a.isSubFinding && (
                        <span className="ml-1 border border-[#0A0A0A] bg-[#F4F1EA] px-1 font-mono text-[9px] uppercase">
                          {summaryLang === "hi" ? "उप-निष्कर्ष" : "Sub-finding"}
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
              {summaryLang === "hi"
                ? "6–7. चार-सदस्यीय AI परिषद और निष्कर्ष"
                : "6–7. Four-Member AI Council & Verdict"}
            </h3>
            {investigationResult ? (
              <div className="space-y-3">
                <p className="font-mono text-[11px] text-[#404040]">
                  {summaryLang === "hi" ? "मोड:" : "Mode:"} <strong>{investigationResult.providerLabel}</strong> ·{" "}
                  {summaryLang === "hi" ? "हटाई गई अमान्य ID:" : "Stripped hallucinated IDs:"}{" "}
                  <strong>{investigationResult.strippedCitationCount}</strong>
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

          {/* Section 10: AC Comparison snapshot (rendered before Section 11) */}
          {sampleAc && acOpts.length > 0 && (
            <section className="space-y-2">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider border-b-2 border-[#0A0A0A] pb-1">
                {summaryLang === "hi"
                  ? "10. उपकरण तुलना झलक (AC · सिंथेटिक विवरण, 8 घंटे/दिन)"
                  : "10. Appliance Comparison Snapshot (AC · Synthetic Specs, 8 hrs/day)"}
              </h3>
              <div className="overflow-x-auto border-2 border-[#0A0A0A]">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="border-b-2 border-[#0A0A0A] bg-[#F4F1EA] uppercase">
                    <tr>
                      <th className="px-3 py-1.5">{summaryLang === "hi" ? "विकल्प" : "Option"}</th>
                      <th className="px-3 py-1.5 text-right">{summaryLang === "hi" ? "पावर" : "Power"}</th>
                      <th className="px-3 py-1.5 text-right">{summaryLang === "hi" ? "kWh/माह" : "kWh/mo"}</th>
                      <th className="px-3 py-1.5 text-right">{summaryLang === "hi" ? "अनुमानित बचत/माह" : "Est. Savings/mo"}</th>
                      <th className="px-3 py-1.5 text-right">{summaryLang === "hi" ? "निवेश" : "Investment"}</th>
                      <th className="px-3 py-1.5 text-right">{summaryLang === "hi" ? "वसूली" : "Payback"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0A0A0A]/20">
                    {acOpts.map((opt) => {
                      const cmp = compareApplianceAlternative(
                        sampleAc,
                        8,
                        opt,
                        ratePerKwh,
                        billingCycleDays
                      );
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
                            {cmp.paybackMonths !== null
                              ? `${cmp.paybackMonths} ${summaryLang === "hi" ? "माह" : "mo"}`
                              : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Sections 8–9, 11–12: Actions, Simulation & Recovery */}
          {activeModel || availableActions.length > 0 ? (
            <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className={`border-2 border-[#0A0A0A] bg-white p-4 space-y-2 ${!simResult && appliedActs.length === 0 ? "md:col-span-2" : ""}`}>
                <h3 className="font-display text-sm font-bold uppercase tracking-wider">
                  {summaryLang === "hi"
                    ? "8–9 और 12. बचत योजना और वसूली सारांश"
                    : "8–9 & 12. Draft Savings Plan & Recovery Summary"}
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
                            <strong>{translateActionCopy(act, summaryLang).title}</strong> —{" "}
                            {summaryLang === "hi" ? "अनुमानित" : "Est."}{" "}
                            {formatInr(act.projectedMonthlySavingsInr)}{summaryLang === "hi" ? "/माह" : "/mo"} (
                            {applied
                              ? summaryLang === "hi"
                                ? "योजना में शामिल"
                                : "IN PLAN"
                              : summaryLang === "hi"
                                ? "उपलब्ध"
                                : "available"}
                            )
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
                  {summaryLang === "hi" ? "लागू निवेश:" : "Applied Investment:"}{" "}
                  <strong>{formatInr(totalInv)}</strong> ·{" "}
                  {summaryLang === "hi" ? "अनुमानित मासिक:" : "Est. Monthly:"}{" "}
                  <strong>{formatInr(totalMonthlySav)}{summaryLang === "hi" ? "/माह" : "/mo"}</strong> ·{" "}
                  {summaryLang === "hi" ? "वसूली:" : "Payback:"} <strong>{paybackLabel}</strong>
                </div>
              </div>

              {(simResult || appliedActs.length > 0) && (
                <div className="border-2 border-[#0A0A0A] bg-[#22C55E]/15 p-4 space-y-2">
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider">
                    {summaryLang === "hi"
                      ? `11. लाइव अनुमानित बचत (${billingCycleDays} दिन चक्र)`
                      : `11. Live Projected Savings (${billingCycleDays}d Cycle)`}
                  </h3>
                  <div className="space-y-1 font-mono text-xs">
                    {simResult ? (
                      <>
                        <div className="flex justify-between">
                          <span>{summaryLang === "hi" ? "मूल खपत" : "Original Consumption"}</span>
                          <span>
                            {simResult.baselineMonthlyKwh} kWh ({formatInr(simResult.baselineMonthlyCostInr)})
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>{summaryLang === "hi" ? "सिम्युलेटेड खपत" : "Simulated Consumption"}</span>
                          <span className="font-bold text-[#3B82F6]">
                            {simResult.simulatedMonthlyKwh} kWh ({formatInr(simResult.simulatedMonthlyCostInr)})
                          </span>
                        </div>
                        <div className="border-t border-[#0A0A0A]/30 pt-1 flex justify-between text-sm font-bold">
                          <span>{summaryLang === "hi" ? "अनुमानित मासिक बचत (सिम)" : "Est. Monthly Savings (Sim)"}</span>
                          <span>{formatInr(simResult.projectedMonthlySavingsInr)}{summaryLang === "hi" ? "/माह" : "/mo"}</span>
                        </div>
                        <div className="flex justify-between font-bold">
                          <span>{summaryLang === "hi" ? "अनुमानित वार्षिक बचत (सिम)" : "Est. Annual Savings (Sim)"}</span>
                          <span>{formatInr(simResult.projectedMonthlySavingsInr * 12)}{summaryLang === "hi" ? "/वर्ष" : "/yr"}</span>
                        </div>
                        {appliedActs.length > 0 &&
                          Math.abs(totalMonthlySav - simResult.projectedMonthlySavingsInr) >= 1 && (
                            <div className="mt-2 border-t border-dashed border-[#0A0A0A]/40 pt-1.5 text-[11px] text-[#0A0A0A]">
                              <div className="flex justify-between font-bold">
                                <span>
                                  {summaryLang === "hi"
                                    ? `चयनित योजना (${appliedActs.length} उपाय)`
                                    : `Selected Plan (${appliedActs.length} actions)`}
                                </span>
                                <span>{formatInr(totalMonthlySav)}{summaryLang === "hi" ? "/माह" : "/mo"}</span>
                              </div>
                              <p className="text-[10px] text-[#404040]">
                                {summaryLang === "hi"
                                  ? "योजना चेकलिस्ट अलग-अलग अनुमानों को जोड़ती है; यह कमरा-स्तर सिम्युलेटर से अलग हो सकती है।"
                                  : "Action checklist sums individual estimates; may differ from room-level simulator controls."}
                              </p>
                            </div>
                          )}
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between text-sm font-bold">
                          <span>Selected Plan Savings</span>
                          <span>{formatInr(totalMonthlySav)}/mo</span>
                        </div>
                        <div className="flex justify-between font-bold">
                          <span>Est. Annual Savings</span>
                          <span>{formatInr(totalMonthlySav * 12)}/yr</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </section>
          ) : (
            <section className="border-2 border-dashed border-[#0A0A0A]/60 bg-[#F4F1EA] p-4 font-mono text-xs">
              <strong>8–12. Building-Level Bills Mode:</strong> No custom actions or appliance inventory drafted yet.{" "}
              <Link href="/savings" className="no-print font-bold underline">
                Draft Savings Plan →
              </Link>
            </section>
          )}

          {/* Section 13: Assumptions & BEE */}
          <footer className="border-t-2 border-[#0A0A0A] pt-4 space-y-1 font-mono text-[11px] text-[#404040]">
            <p>
              <strong>13. {climateCopy.reportBeePrefix}</strong>{" "}
              <a
                href={BEE_BUILDINGS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline hover:text-[#3B82F6]"
              >
                {summaryLang === "hi"
                  ? "BEE भवन ऊर्जा दक्षता"
                  : "BEE Energy Efficiency in Buildings"}
              </a>{" "}
              {summaryLang === "hi"
                ? `· सेटपॉइंट बचत (~${beeSetpointPctPerDegree}%/°C), CEA v22.0 (${emissionFactor} kg CO₂/kWh) और ₹${ratePerKwh}/kWh दर संपादन योग्य अनुमान हैं।`
                : `· Setpoint savings (~${beeSetpointPctPerDegree}%/°C), CEA v22.0 (${emissionFactor} kg CO₂/kWh), and ₹${ratePerKwh}/kWh tariff are editable assumptions.`}
            </p>
            <p>
              {summaryLang === "hi"
                ? "केवल मासिक बिल से किसी उपकरण की खराबी पक्की नहीं की जा सकती; योग्य इलेक्ट्रीशियन से मौके पर जांच कराने की सलाह दी जाती है।"
                : "Monthly bills cannot independently establish equipment defects; physical inspection by a qualified professional is recommended."}
            </p>
          </footer>
        </article>
      </main>

      <div className="no-print">
        <EvidenceDrawer />
        <ReportFindingModal
          open={reportModalOpen}
          onClose={() => setReportModalOpen(false)}
          buildingName={buildingName}
          currentBill={latestBill ?? null}
          previousBill={bills.length >= 2 ? bills[bills.length - 2] : undefined}
          attribution={attr}
          anomalies={activeAnoms}
          dataSourceMode={dataSourceMode}
        />
      </div>
    </div>
  );
}

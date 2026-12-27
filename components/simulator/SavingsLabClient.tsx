"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  Building2,
  Check,
  ChevronDown,
  ClipboardCheck,
  Fan,
  Flame,
  Info,
  Lightbulb,
  Plus,
  Refrigerator,
  RotateCcw,
  Snowflake,
  Sun,
  Undo2,
  Upload,
  Zap,
} from "lucide-react";
import { TopNav } from "@/components/ui/TopNav";
import { EvidenceDrawer } from "@/components/ui/EvidenceDrawer";
import { ApplianceComparator } from "@/components/comparator/ApplianceComparator";
import { AddCustomDeviceModal } from "./AddCustomDeviceModal";
import { ConservationSimulator } from "./ConservationSimulator";
import { BudgetPlanner } from "./BudgetPlanner";
import { DraftSavingsPlan } from "./DraftSavingsPlan";
import { ClimateImpactPanel } from "@/components/savings/ClimateImpactPanel";
import { SolarTipsModal } from "@/components/savings/SolarTipsModal";
import { classifyConservationTag } from "@/lib/calculations/climate";
import { CLIMATE_STRINGS } from "@/lib/i18n/climate-strings";
import { useInvestigationStore } from "@/store/investigationStore";
import { useLanguageStore } from "@/store/languageStore";
import { APP_STRINGS } from "@/lib/i18n/strings";
import { SAVINGS_TWIN_STRINGS } from "@/lib/i18n/savings-twin-strings";
import {
  translateActionCopy,
  translatePaybackLabel,
} from "@/lib/i18n/dynamic-labels";
import {
  useActiveInvestigationModel,
  type HotelPageInitialData,
} from "@/lib/hooks/useActiveInvestigationModel";
import type { BudgetPlanOption } from "@/lib/simulation/hotel-savings-lab";
import { formatInr } from "@/lib/calculations/format";
import type { ConservationAction } from "@/types";

interface SavingsLabClientProps {
  initialData: HotelPageInitialData;
}

function getActionVisual(action: ConservationAction) {
  const key = `${action.id} ${action.title}`.toLowerCase();
  if (/\bac\b|air\s*cond|cooling|thermostat|24°c/.test(key)) {
    return { Icon: Snowflake, bg: "bg-[#DBEAFE]", border: "border-t-[#3B82F6]", accent: "#3B82F6" };
  }
  if (/fan|bldc/.test(key)) {
    return { Icon: Fan, bg: "bg-[#CCFBF1]", border: "border-t-[#14B8A6]", accent: "#14B8A6" };
  }
  if (/geyser|water\s*heater|boiler|heat/.test(key)) {
    return { Icon: Flame, bg: "bg-[#FFEDD5]", border: "border-t-[#F97316]", accent: "#F97316" };
  }
  if (/fridge|refrigerator|freezer|cooler/.test(key)) {
    return { Icon: Refrigerator, bg: "bg-[#E0F2FE]", border: "border-t-[#0EA5E9]", accent: "#0EA5E9" };
  }
  if (/led|light|lamp|signage/.test(key)) {
    return { Icon: Lightbulb, bg: "bg-[#FEF9C3]", border: "border-t-[#EAB308]", accent: "#EAB308" };
  }
  if (/circuit|spike|meter|audit/.test(key)) {
    return { Icon: Activity, bg: "bg-[#F3E8FF]", border: "border-t-[#A855F7]", accent: "#A855F7" };
  }
  if (/checklist|closing|shutoff|off-hours/.test(key)) {
    return { Icon: ClipboardCheck, bg: "bg-[#DCFCE7]", border: "border-t-[#22C55E]", accent: "#22C55E" };
  }
  return { Icon: Zap, bg: "bg-[#FEF9C3]", border: "border-t-[#0A0A0A]", accent: "#0A0A0A" };
}

export function SavingsLabClient({ initialData }: SavingsLabClientProps) {
  const [addDeviceOpen, setAddDeviceOpen] = useState(false);
  const [billCutPct, setBillCutPct] = useState<number>(10);
  const [expandedActionId, setExpandedActionId] = useState<string | null>(null);
  const [solarTipsOpen, setSolarTipsOpen] = useState(false);
  const lang = useLanguageStore((s) => s.lang);
  const ts = APP_STRINGS[lang].savings;
  const sv = SAVINGS_TWIN_STRINGS[lang].savings;
  const appLanguage = useInvestigationStore((s) => s.language);
  const climateCopy = CLIMATE_STRINGS[appLanguage];

  const resetToHotelDemo = useInvestigationStore((s) => s.resetToHotelDemo);
  const {
    dataSourceMode,
    uploadedFileName,
    dataset,
    bills,
    latestBill,
    targetLabel,
    actualBilledDailyKwh,
    ratePerKwh,
    activeModel,
    availableActions,
    simResult,
    appliedActionIds,
    customDevices,
    toggleActionWithOverrides,
    toggleAppliedAction,
    applyActionOverrides,
    clearActionOverrides,
  } = useActiveInvestigationModel(initialData);

  const handleToggleAction = (action: ConservationAction) => {
    toggleActionWithOverrides(action);
  };

  const handleApplyPlan = (plan: BudgetPlanOption) => {
    for (const act of availableActions) {
      const shouldBeApplied = plan.actions.some((p) => p.id === act.id);
      const isApplied = appliedActionIds.includes(act.id);
      if (shouldBeApplied && !isApplied) {
        toggleAppliedAction(act.id);
        applyActionOverrides(act);
      } else if (!shouldBeApplied && isApplied) {
        toggleAppliedAction(act.id);
        clearActionOverrides(act);
      }
    }
  };

  const handleSelectPhaseActions = (phaseActions: ConservationAction[]) => {
    for (const act of phaseActions) {
      if (!appliedActionIds.includes(act.id)) {
        toggleAppliedAction(act.id);
        applyActionOverrides(act);
      }
    }
  };

  const planBuildingName = activeModel
    ? activeModel.building.name
    : uploadedFileName ?? "Uploaded Building";
  const planBaselineCostInr = simResult
    ? simResult.baselineMonthlyCostInr
    : Math.round(actualBilledDailyKwh * 30 * ratePerKwh);

  const isBuildingLevelCsvOnly =
    dataSourceMode === "uploaded_csv" && activeModel === null;

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <TopNav />

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-6 pb-28 md:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="border border-[#0A0A0A] bg-[#FACC15] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                {ts.badge}
              </span>
              {activeModel?.origin === "uploaded_room_csv" && (
                <span className="border border-[#0A0A0A] bg-[#22C55E] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                  {sv.activeUploadedRoom} ({activeModel.building.name})
                </span>
              )}
              {activeModel?.origin === "custom_builder" && (
                <span className="border border-[#0A0A0A] bg-[#3B82F6] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                  {sv.activeCustomBuilding} ({activeModel.building.name})
                </span>
              )}
              {activeModel?.origin === "custom_devices_only" && (
                <span className="border border-[#0A0A0A] bg-[#22C55E] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                  {sv.activeCustomDevices} ({customDevices.length})
                </span>
              )}
              {isBuildingLevelCsvOnly && (
                <span className="border border-[#0A0A0A] bg-[#FFF3C4] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                  {sv.buildingLevelCsvMode}
                </span>
              )}
            </div>
            <h1 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight">
              {ts.heading}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setSolarTipsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0A0A0A] bg-[#FEF08A] px-3.5 py-2.5 font-display text-xs font-bold uppercase text-[#0A0A0A] shadow-[0_0_14px_rgba(250,204,21,0.75),3px_3px_0px_#0A0A0A] transition-all hover:bg-[#FACC15]"
            >
              <Sun className="h-4 w-4 text-[#B45309]" />
              {lang === "hi"
                ? "सोलर टिप्स"
                : lang === "mr"
                  ? "सोलर टिप्स"
                  : lang === "ta"
                    ? "சோலார் குறிப்புகள்"
                    : "Solar Tips"}
            </button>
            <button
              type="button"
              onClick={() => setAddDeviceOpen(true)}
              className="btn-volt inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs"
            >
              <Plus className="h-4 w-4" />
              {sv.addCustomDevice}
              {customDevices.length > 0 ? ` (${customDevices.length})` : ""}
            </button>

            {simResult ? (
            <div className="card-brutal flex flex-wrap items-center gap-4 px-4 py-2.5 font-mono text-xs">
              <div>
                <span className="text-[10px] uppercase text-[#404040]">
                  {ts.original30d} · ₹{ratePerKwh}/kWh
                </span>
                <p className="text-base font-bold">
                  {formatInr(simResult.baselineMonthlyCostInr)}
                </p>
              </div>
              <div className="h-8 w-[2px] bg-[#0A0A0A]" />
              <div>
                <span className="text-[10px] uppercase text-[#404040]">{ts.simulated30d}</span>
                <p className="text-base font-bold text-[#3B82F6]">
                  {formatInr(simResult.simulatedMonthlyCostInr)}
                </p>
              </div>
              <div className="h-8 w-[2px] bg-[#0A0A0A]" />
              <div>
                <span className="text-[10px] uppercase text-[#404040]">
                  {ts.estMonthlySavings}
                </span>
                <p className="text-base font-bold text-[#22C55E]">
                  {formatInr(simResult.projectedMonthlySavingsInr)}/mo
                </p>
              </div>
            </div>
          ) : (
            latestBill && (
              <div className="card-brutal flex flex-wrap items-center gap-4 px-4 py-2.5 font-mono text-xs">
                <div>
                  <span className="text-[10px] uppercase text-[#404040]">
                    {sv.latestUploadedLabel} ({latestBill.billLabel})
                  </span>
                  <p className="text-base font-bold">
                    {formatInr(latestBill.totalBillInr)}
                  </p>
                </div>
                <div className="h-8 w-[2px] bg-[#0A0A0A]" />
                <div>
                  <span className="text-[10px] uppercase text-[#404040]">{sv.dailyAvgLabel}</span>
                  <p className="text-base font-bold">{latestBill.dailyKwh} kWh/day</p>
                </div>
                <div className="h-8 w-[2px] bg-[#0A0A0A]" />
                <div>
                  <span className="text-[10px] uppercase text-[#404040]">{sv.activeRateLabel}</span>
                  <p className="text-base font-bold">₹{ratePerKwh}/kWh</p>
                </div>
              </div>
            )
          )}
          </div>
        </div>

        <DraftSavingsPlan
          buildingName={planBuildingName}
          targetBillLabel={targetLabel}
          baselineMonthlyCostInr={planBaselineCostInr}
          ratePerKwh={ratePerKwh}
          allActions={availableActions}
          appliedActionIds={appliedActionIds}
          onToggleAction={handleToggleAction}
          onSelectPhaseActions={handleSelectPhaseActions}
        />

        <ClimateImpactPanel
          bills={bills}
          projectedMonthlyKwhReduction={
            appliedActionIds.length > 0
              ? availableActions
                  .filter((a) => appliedActionIds.includes(a.id))
                  .reduce((sum, a) => sum + a.estimatedMonthlyKwhReduction, 0)
              : simResult && simResult.projectedMonthlyKwhSavings > 0
                ? simResult.projectedMonthlyKwhSavings
                : isBuildingLevelCsvOnly
                  ? Math.round(actualBilledDailyKwh * 30 * (billCutPct / 100))
                  : 0
          }
        />

        {isBuildingLevelCsvOnly ? (
          <section className="card-brutal-hero border-t-[6px] border-t-[#FACC15] bg-white p-6 space-y-5">
            <div className="flex items-start gap-3">
              <Lightbulb className="mt-0.5 h-6 w-6 shrink-0 text-[#A855F7]" />
              <div className="space-y-1.5">
                <h2 className="font-display text-lg font-bold uppercase tracking-tight">
                  {sv.estimatorTitle}
                </h2>
                <p className="text-sm leading-relaxed text-[#404040]">
                  {sv.estimatorDesc(targetLabel, actualBilledDailyKwh, ratePerKwh)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[5, 10, 15, 20].map((pct) => {
                const monthlyKwh = Math.round(actualBilledDailyKwh * 30 * (pct / 100));
                const monthlyInr = Math.round(monthlyKwh * ratePerKwh);
                const selected = billCutPct === pct;
                return (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setBillCutPct(pct)}
                    className={`rounded-xl border-2 border-[#0A0A0A] p-3 text-left transition-all ${
                      selected
                        ? "bg-[#FACC15] shadow-[4px_4px_0px_#0A0A0A]"
                        : "bg-[#F4F1EA] hover:bg-white"
                    }`}
                  >
                    <p className="font-mono text-xs font-bold uppercase">{sv.dailyUseCut(pct)}</p>
                    <p className="mt-1 font-display text-xl font-bold text-[#0A0A0A]">
                      {formatInr(monthlyInr)}/mo
                    </p>
                    <p className="font-mono text-[11px] text-[#404040]">
                      {sv.savesKwh(monthlyKwh.toLocaleString("en-IN"))}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-[#0A0A0A]/15 pt-4">
              <button
                type="button"
                onClick={() => setAddDeviceOpen(true)}
                className="btn-volt inline-flex items-center gap-2 px-4 py-2.5 text-xs"
              >
                <Plus className="h-4 w-4" />
                {sv.addEquipmentOptional}
              </button>
              <button
                type="button"
                onClick={resetToHotelDemo}
                className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {sv.switchToHotelDemo}
              </button>
            </div>
          </section>
        ) : (
          activeModel &&
          simResult && (
            <>
              {/* Visual 2-Column Action Cards Grid */}
              <section className="card-brutal-hero overflow-hidden bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#0A0A0A] bg-[#22C55E] px-5 py-3">
                  <div className="flex items-center gap-2">
                    <Lightbulb className="h-5 w-5 text-[#0A0A0A]" />
                    <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
                      {sv.practicalWaysTitle}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border-2 border-[#0A0A0A] bg-[#FACC15] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                      {appliedActionIds.length}/{availableActions.length}{" "}
                      {lang === "hi" ? "लागू" : "APPLIED"}
                    </span>
                    <span className="rounded-full border-2 border-[#0A0A0A] bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                      {sv.basedOnData(targetLabel)}
                    </span>
                  </div>
                </div>

                {(() => {
                  const maxSavingsInr = Math.max(
                    1,
                    ...availableActions.map((a) => a.projectedMonthlySavingsInr)
                  );
                  const sortedActions = [...availableActions].sort(
                    (a, b) => b.projectedMonthlySavingsInr - a.projectedMonthlySavingsInr
                  );
                  const hi = lang === "hi";
                  return (
                    <div className="grid grid-cols-1 gap-4 bg-[#F4F1EA]/60 p-4 md:grid-cols-2 md:p-5">
                      {sortedActions.map((action, idx) => {
                        const isApplied = appliedActionIds.includes(action.id);
                        const actText = translateActionCopy(action, lang);
                        const { Icon, bg, accent, border } = getActionVisual(action);
                        const barPct = Math.max(
                          8,
                          Math.round((action.projectedMonthlySavingsInr / maxSavingsInr) * 100)
                        );
                        const isTopWin = idx === 0 && action.projectedMonthlySavingsInr > 0;
                        const isExpanded = expandedActionId === action.id;

                        return (
                          <article
                            key={action.id}
                            className={`flex flex-col justify-between gap-3 rounded-2xl border-2 border-[#0A0A0A] border-t-[6px] ${border} p-4 shadow-[4px_4px_0px_#0A0A0A] transition-all hover:-translate-y-0.5 ${
                              isApplied ? "bg-[#F0FDF4]" : "bg-white"
                            }`}
                          >
                            {/* Top Row: Icon + Crisp Title + Toggle Button */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A] ${bg}`}
                                >
                                  <Icon className="h-5 w-5 text-[#0A0A0A]" />
                                </span>
                                <div className="min-w-0">
                                  {isTopWin && (
                                    <span className="mb-0.5 inline-block rounded-full border border-[#0A0A0A] bg-[#FACC15] px-2 py-0 font-mono text-[9px] font-bold uppercase text-[#0A0A0A]">
                                      {hi ? "★ #1 बचत" : "★ #1 Saver"}
                                    </span>
                                  )}
                                  <h3 className="font-display text-sm font-bold leading-snug text-[#0A0A0A]">
                                    {actText.title}
                                  </h3>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleToggleAction(action)}
                                className={`inline-flex shrink-0 items-center gap-1 px-3 py-1.5 text-[11px] ${
                                  isApplied ? "btn-secondary" : "btn-volt"
                                }`}
                              >
                                {isApplied ? (
                                  <>
                                    <Undo2 className="h-3.5 w-3.5" />
                                    {sv.undoBtn}
                                  </>
                                ) : (
                                  <>
                                    <Check className="h-3.5 w-3.5" />
                                    {sv.applyBtn}
                                  </>
                                )}
                              </button>
                            </div>

                            {/* Hero Highlight Strip: Big ₹ + Progress Bar */}
                            <div className="space-y-1.5">
                              <div className="flex items-baseline justify-between gap-2">
                                <div className="flex items-baseline gap-1">
                                  <span className="font-display text-3xl font-black tracking-tight text-[#15803D]">
                                    {formatInr(action.projectedMonthlySavingsInr)}
                                  </span>
                                  <span className="font-mono text-xs font-bold text-[#15803D]/80">
                                    {hi ? "/माह" : "/mo"}
                                  </span>
                                </div>
                                <span className="rounded-md border border-[#0A0A0A]/25 bg-[#F4F1EA] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0A0A0A]">
                                  {action.estimatedMonthlyKwhReduction} {hi ? "kWh/माह" : "kWh/mo"}
                                </span>
                              </div>
                              <div className="h-2.5 w-full overflow-hidden rounded-full border-2 border-[#0A0A0A] bg-[#F4F1EA]">
                                <div
                                  style={{ width: `${barPct}%`, backgroundColor: accent }}
                                  className="h-full transition-all duration-300"
                                />
                              </div>
                            </div>

                            {/* Highlight Pills + Optional Details Toggle */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded-full border border-[#0A0A0A] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                    action.investmentInr === 0 ? "bg-[#22C55E]" : "bg-[#F4F1EA]"
                                  }`}
                                >
                                  {action.investmentInr === 0
                                    ? hi ? "₹0 मुफ़्त" : "₹0 Free"
                                    : formatInr(action.investmentInr)}
                                </span>
                                <span className="rounded-full border border-[#0A0A0A] bg-[#FACC15] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                                  {action.paybackMonths === 0
                                    ? hi ? "तुरंत" : "Instant"
                                    : action.paybackMonths !== null
                                      ? `${action.paybackMonths} ${hi ? "माह" : "mo"}`
                                      : "—"}
                                </span>
                                <span className="rounded-full border border-[#0A0A0A]/30 bg-white px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[#404040]">
                                  {climateCopy.tags[classifyConservationTag(action)]}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedActionId(isExpanded ? null : action.id)
                                }
                                className="inline-flex items-center gap-0.5 font-mono text-[10px] font-bold uppercase text-[#404040] hover:text-[#0A0A0A]"
                              >
                                {hi ? "विवरण" : "Why?"}
                                <ChevronDown
                                  className={`h-3 w-3 transition-transform ${
                                    isExpanded ? "rotate-180" : ""
                                  }`}
                                />
                              </button>
                            </div>

                            {/* Hidden By Default — Expands Only On Click */}
                            {isExpanded && (
                              <p className="rounded-xl border border-[#0A0A0A]/20 bg-[#F4F1EA] px-3 py-2 text-xs leading-relaxed text-[#262626]">
                                {actText.explanation}
                              </p>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  );
                })()}
              </section>

              {/* Collapsed Advanced Simulator, Budget & Appliance Upgrade Table */}
              <details className="card-brutal bg-white">
                <summary className="cursor-pointer select-none px-5 py-3.5 font-display text-sm font-bold uppercase tracking-tight hover:bg-[#F4F1EA]">
                  {sv.advancedSummary}
                </summary>
                <div className="space-y-6 border-t-2 border-[#0A0A0A] bg-[#F4F1EA]/50 p-5">
                  <ConservationSimulator
                    simResult={simResult}
                    appliances={activeModel.appliances}
                    replacementOptions={dataset.replacementOptions}
                    availableActions={availableActions}
                    appliedActionIds={appliedActionIds}
                    onToggleAction={handleToggleAction}
                  />

                  <BudgetPlanner
                    availableActions={availableActions}
                    onApplyPlan={handleApplyPlan}
                  />

                  <ApplianceComparator
                    appliances={activeModel.appliances}
                    replacementOptions={dataset.replacementOptions}
                    ratePerKwh={ratePerKwh}
                  />
                </div>
              </details>
            </>
          )
        )}
      </main>

      <AddCustomDeviceModal
        open={addDeviceOpen}
        onClose={() => setAddDeviceOpen(false)}
        rooms={activeModel?.rooms ?? []}
        commonAreas={activeModel?.building.commonAreas ?? []}
        existingApplianceIds={activeModel?.appliances.map((a) => a.id) ?? []}
        ratePerKwh={ratePerKwh}
      />
      <SolarTipsModal open={solarTipsOpen} onClose={() => setSolarTipsOpen(false)} />
      <EvidenceDrawer />
    </div>
  );
}

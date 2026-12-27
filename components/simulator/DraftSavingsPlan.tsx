"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckSquare,
  Square,
  Plus,
  Download,
  FileText,
  Target,
  Trash2,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import {
  buildDraftSavingsPlanMarkdown,
  summarizeDraftSavingsPlan,
} from "@/lib/simulation/savings-plan";
import { formatInr } from "@/lib/calculations/format";
import {
  classifyConservationTag,
  estimateCarbonImpact,
} from "@/lib/calculations/climate";
import { CLIMATE_STRINGS } from "@/lib/i18n/climate-strings";
import { useInvestigationStore } from "@/store/investigationStore";
import { useSimulationStore } from "@/store/simulationStore";
import { useLanguageStore } from "@/store/languageStore";
import { SAVINGS_TWIN_STRINGS } from "@/lib/i18n/savings-twin-strings";
import {
  translateActionCopy,
  translatePaybackLabel,
  translatePhaseCopy,
} from "@/lib/i18n/dynamic-labels";
import type { ConservationAction } from "@/types";

interface DraftSavingsPlanProps {
  buildingName: string;
  targetBillLabel: string;
  baselineMonthlyCostInr: number;
  ratePerKwh: number;
  allActions: ConservationAction[];
  appliedActionIds: string[];
  onToggleAction: (action: ConservationAction) => void;
  onSelectPhaseActions: (actions: ConservationAction[]) => void;
}

const GOAL_PCT_PRESETS = [10, 15, 20];

export function DraftSavingsPlan({
  buildingName,
  targetBillLabel,
  baselineMonthlyCostInr,
  ratePerKwh,
  allActions,
  appliedActionIds,
  onToggleAction,
  onSelectPhaseActions,
}: DraftSavingsPlanProps) {
  const customPlanActions = useSimulationStore((s) => s.customPlanActions);
  const addCustomPlanAction = useSimulationStore((s) => s.addCustomPlanAction);
  const removeCustomPlanAction = useSimulationStore((s) => s.removeCustomPlanAction);
  const emissionFactor = useSimulationStore((s) => s.emissionFactorKgPerKwh);
  const appLanguage = useInvestigationStore((s) => s.language);
  const climateCopy = CLIMATE_STRINGS[appLanguage];
  const lang = useLanguageStore((s) => s.lang);
  const pl = SAVINGS_TWIN_STRINGS[lang].plan;

  const defaultGoal = Math.max(1000, Math.round(baselineMonthlyCostInr * 0.15));
  const [targetSavingsInr, setTargetSavingsInr] = useState<number>(defaultGoal);

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customCost, setCustomCost] = useState("0");
  const [customSavings, setCustomSavings] = useState("1000");
  const [customNotes, setCustomNotes] = useState("");

  const summary = useMemo(
    () =>
      summarizeDraftSavingsPlan({
        allActions,
        appliedActionIds,
        baselineMonthlyCostInr,
        targetSavingsInr,
      }),
    [allActions, appliedActionIds, baselineMonthlyCostInr, targetSavingsInr]
  );

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    const created = addCustomPlanAction({
      title: customTitle,
      explanation: customNotes,
      investmentInr: Number(customCost) || 0,
      projectedMonthlySavingsInr: Number(customSavings) || 0,
      ratePerKwh,
    });
    onToggleAction(created);
    setCustomTitle("");
    setCustomCost("0");
    setCustomSavings("1000");
    setCustomNotes("");
    setShowCustomForm(false);
  };

  const handleDownloadPlan = () => {
    const md = buildDraftSavingsPlanMarkdown({
      buildingName,
      targetBillLabel,
      ratePerKwh,
      summary,
    });
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wattwise-savings-plan-${targetBillLabel.toLowerCase().replace(/\s+/g, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const phase1Actions = summary.phases[0]?.actions ?? [];

  return (
    <section className="card-brutal-hero overflow-hidden bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
        <div className="flex items-center gap-2">
          <Target className="h-5 w-5 text-[#0A0A0A]" />
          <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
            {pl.title}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {phase1Actions.length > 0 && (
            <button
              type="button"
              onClick={() => onSelectPhaseActions(phase1Actions)}
              className="btn-secondary inline-flex items-center gap-1 px-3 py-1 text-[11px] uppercase"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#22C55E]" />
              {pl.selectZeroCost}
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadPlan}
            className="btn-secondary inline-flex items-center gap-1 px-3 py-1 text-[11px] uppercase"
          >
            <Download className="h-3.5 w-3.5" />
            {pl.exportMd}
          </button>
        </div>
      </div>

      <div className="space-y-6 p-5">
        {/* Top Goal + Post-Plan Bill Forecast */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 border-2 border-[#0A0A0A] bg-[#F4F1EA] p-4 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase text-[#404040]">
                {pl.monthlyGoal}
              </span>
              <span className="font-mono text-xs font-bold text-[#0A0A0A]">
                {pl.ofTarget(summary.goalProgressPct)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {GOAL_PCT_PRESETS.map((pct) => {
                const presetVal = Math.max(500, Math.round((baselineMonthlyCostInr * pct) / 100));
                const active = Math.abs(targetSavingsInr - presetVal) < 50;
                return (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setTargetSavingsInr(presetVal)}
                    className={`border-2 border-[#0A0A0A] px-2.5 py-1 font-mono text-[11px] font-bold ${
                      active ? "bg-[#FACC15]" : "bg-white hover:bg-white/80"
                    }`}
                  >
                    -{pct}% ({formatInr(presetVal)})
                  </button>
                );
              })}
              <div className="flex items-center gap-1 border-2 border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-xs">
                <span>₹</span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={targetSavingsInr}
                  onChange={(e) => setTargetSavingsInr(Math.max(0, Number(e.target.value) || 0))}
                  aria-label="Custom monthly savings target in INR"
                  className="w-20 font-bold focus:outline-none"
                />
              </div>
            </div>

            <div className="h-4 w-full overflow-hidden border-2 border-[#0A0A0A] bg-white">
              <div
                style={{ width: `${summary.goalProgressPct}%` }}
                className={`h-full transition-all ${
                  summary.goalMet ? "bg-[#22C55E]" : "bg-[#3B82F6]"
                }`}
              />
            </div>

            <p className="font-mono text-[11px] text-[#404040]">
              {summary.goalMet
                ? pl.goalMetNote(formatInr(summary.projectedMonthlySavingsInr))
                : pl.goalPendingNote(formatInr(targetSavingsInr))}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
            <div className="border-2 border-[#0A0A0A] bg-white p-3">
              <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                {pl.current30d}
              </p>
              <p className="mt-1 tabular-nums-mono text-xl font-bold">
                {formatInr(summary.baselineMonthlyCostInr)}
              </p>
              <p className="font-mono text-[10px] text-[#404040]">{targetBillLabel}</p>
            </div>

            <div className="border-2 border-[#0A0A0A] bg-[#22C55E]/15 p-3">
              <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                {pl.afterPlanEst}
              </p>
              <p className="mt-1 tabular-nums-mono text-xl font-bold text-[#0A0A0A]">
                {formatInr(summary.projectedPostPlanBillInr)}
              </p>
              <p className="font-mono text-[10px] font-bold text-[#22C55E]">
                {pl.billReduction(summary.projectedBillReductionPct)}
              </p>
            </div>

            <div className="border-2 border-[#0A0A0A] bg-white p-3">
              <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                {pl.estSavings}
              </p>
              <p className="mt-1 tabular-nums-mono text-xl font-bold text-[#22C55E]">
                {formatInr(summary.projectedMonthlySavingsInr)}{lang === "hi" ? "/माह" : "/mo"}
              </p>
              <p className="font-mono text-[10px] text-[#404040]">
                {formatInr(summary.projectedAnnualSavingsInr)}{lang === "hi" ? "/वर्ष" : "/yr"}
              </p>
            </div>

            <div className="border-2 border-[#0A0A0A] bg-white p-3">
              <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                {pl.investmentPayback}
              </p>
              <p className="mt-1 tabular-nums-mono text-xl font-bold">
                {formatInr(summary.totalInvestmentInr)}
              </p>
              <p className="font-mono text-[10px] text-[#404040]">
                {summary.combinedPaybackMonths !== null
                  ? translatePaybackLabel(summary.combinedPaybackMonths, lang, "immediate")
                  : pl.selectActionsHint}
              </p>
            </div>
          </div>
        </div>

        {/* Phased Checklist */}
        <div className="space-y-4">
          {summary.phases.map((phase) => {
            if (phase.actions.length === 0) return null;
            const phaseText = translatePhaseCopy(phase.id, phase.title, phase.subtitle, lang);
            return (
              <div key={phase.id} className="border-2 border-[#0A0A0A] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0A0A0A] bg-[#F4F1EA] px-4 py-2.5">
                  <div>
                    <h3 className="font-display text-sm font-bold uppercase tracking-tight">
                      {phaseText.title}
                    </h3>
                    <p className="font-mono text-[11px] text-[#404040]">{phaseText.subtitle}</p>
                  </div>
                  <span className="border border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[10px] font-bold">
                    {pl.selectedCount(
                      phase.actions.filter((a) => appliedActionIds.includes(a.id)).length,
                      phase.actions.length
                    )}
                  </span>
                </div>

                <div className="divide-y divide-[#0A0A0A]/20">
                  {phase.actions.map((act) => {
                    const checked = appliedActionIds.includes(act.id);
                    const isCustom = customPlanActions.some((c) => c.id === act.id);
                    const actText = translateActionCopy(act, lang);
                    return (
                      <div
                        key={act.id}
                        className={`flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                          checked ? "bg-[#22C55E]/10" : "bg-white hover:bg-[#F4F1EA]/40"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleAction(act)}
                          className="flex items-start gap-3 text-left"
                        >
                          {checked ? (
                            <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#22C55E]" />
                          ) : (
                            <Square className="mt-0.5 h-5 w-5 shrink-0 text-[#0A0A0A]" />
                          )}
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="border border-[#0A0A0A] bg-[#F0FDF4] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#0A0A0A]">
                                {climateCopy.tags[classifyConservationTag(act)]}
                              </span>
                              {act.effortLevel && (
                                <span className="border border-[#0A0A0A]/40 bg-[#F4F1EA] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#404040]">
                                  {climateCopy.effortLabels[act.effortLevel]}
                                </span>
                              )}
                              {act.triggerReason && (
                                <span className="border border-[#0A0A0A]/30 bg-[#FFF3C4] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#0A0A0A]">
                                  {climateCopy.whyLabel} {act.triggerReason}
                                </span>
                              )}
                            </div>
                            <p className="font-display text-sm font-bold text-[#0A0A0A]">
                              {actText.title}
                            </p>
                            <p className="text-xs leading-relaxed text-[#404040]">
                              {actText.explanation}
                            </p>
                            <p className="font-mono text-[10px] text-[#404040]">
                              {actText.assumptionNote}
                            </p>
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-3 pl-8 sm:pl-0">
                          <div className="text-left sm:text-right font-mono text-xs">
                            <p className="font-bold text-[#22C55E]">
                              +{formatInr(act.projectedMonthlySavingsInr)}{lang === "hi" ? "/माह" : "/mo"}
                            </p>
                            {act.estimatedMonthlyKwhReduction > 0 && (
                              <p className="text-[10px] font-bold text-[#166534]">
                                {climateCopy.co2PerMonthShort(
                                  estimateCarbonImpact(
                                    act.estimatedMonthlyKwhReduction,
                                    emissionFactor
                                  ).kgCo2
                                )}
                              </p>
                            )}
                            <p className="text-[10px] text-[#404040]">
                              {act.investmentInr === 0
                                ? lang === "hi"
                                  ? "₹0 खर्च"
                                  : "₹0 cost"
                                : `${lang === "hi" ? "लागत" : "Cost"} ${formatInr(act.investmentInr)}`}
                              {act.paybackMonths && act.paybackMonths > 0
                                ? ` · ${act.paybackMonths}${lang === "hi" ? " माह" : "m"}`
                                : ""}
                            </p>
                          </div>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() => {
                                if (checked) onToggleAction(act);
                                removeCustomPlanAction(act.id);
                              }}
                              className="btn-secondary p-1.5"
                              aria-label={`Remove ${act.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-[#FF4D4D]" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Add Your Own Custom Plan Item + Report CTA */}
        <div className="space-y-3 border-t-2 border-[#0A0A0A] pt-4">
          {!showCustomForm ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowCustomForm(true)}
                className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase"
              >
                <Plus className="h-3.5 w-3.5" />
                {pl.addOwnAction}
              </button>

              <Link
                href="/report"
                className="btn-volt inline-flex items-center gap-2 px-5 py-2.5 text-xs"
              >
                <FileText className="h-4 w-4" />
                {pl.finalizeReport(summary.selectedActions.length)}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleAddCustom}
              className="grid grid-cols-1 gap-3 border-2 border-[#0A0A0A] bg-[#F4F1EA] p-4 sm:grid-cols-12"
            >
              <div className="sm:col-span-5">
                <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                  {pl.actionTitleLabel}
                </label>
                <input
                  type="text"
                  required
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder={pl.actionTitlePlaceholder}
                  className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                  {pl.costLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  value={customCost}
                  onChange={(e) => setCustomCost(e.target.value)}
                  className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                  {pl.savingsLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  value={customSavings}
                  onChange={(e) => setCustomSavings(e.target.value)}
                  className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                  {pl.noteLabel}
                </label>
                <input
                  type="text"
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder={pl.notePlaceholder}
                  className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 sm:col-span-12">
                <button
                  type="button"
                  onClick={() => setShowCustomForm(false)}
                  className="btn-secondary px-3 py-1.5 text-xs uppercase"
                >
                  {pl.cancelBtn}
                </button>
                <button type="submit" className="btn-volt px-4 py-1.5 text-xs">
                  {pl.addBtn}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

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
import { useSimulationStore } from "@/store/simulationStore";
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
            Draft Your Savings Plan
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
              Select All ₹0 Quick Wins
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadPlan}
            className="btn-secondary inline-flex items-center gap-1 px-3 py-1 text-[11px] uppercase"
          >
            <Download className="h-3.5 w-3.5" />
            Export Plan (.MD)
          </button>
        </div>
      </div>

      <div className="space-y-6 p-5">
        {/* Top Goal + Post-Plan Bill Forecast */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 border-2 border-[#0A0A0A] bg-[#F4F1EA] p-4 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase text-[#404040]">
                Monthly Savings Goal
              </span>
              <span className="font-mono text-xs font-bold text-[#0A0A0A]">
                {summary.goalProgressPct}% of target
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
                  step={500}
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
                ? `Goal met! Selected actions save an estimated ${formatInr(summary.projectedMonthlySavingsInr)}/mo.`
                : `Check off actions below to reach your ${formatInr(targetSavingsInr)}/mo target.`}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
            <div className="border-2 border-[#0A0A0A] bg-white p-3">
              <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                Current (30d)
              </p>
              <p className="mt-1 tabular-nums-mono text-xl font-bold">
                {formatInr(summary.baselineMonthlyCostInr)}
              </p>
              <p className="font-mono text-[10px] text-[#404040]">{targetBillLabel}</p>
            </div>

            <div className="border-2 border-[#0A0A0A] bg-[#22C55E]/15 p-3">
              <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                After Plan (Est.)
              </p>
              <p className="mt-1 tabular-nums-mono text-xl font-bold text-[#0A0A0A]">
                {formatInr(summary.projectedPostPlanBillInr)}
              </p>
              <p className="font-mono text-[10px] font-bold text-[#22C55E]">
                -{summary.projectedBillReductionPct}% bill
              </p>
            </div>

            <div className="border-2 border-[#0A0A0A] bg-white p-3">
              <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                Est. Savings
              </p>
              <p className="mt-1 tabular-nums-mono text-xl font-bold text-[#22C55E]">
                {formatInr(summary.projectedMonthlySavingsInr)}/mo
              </p>
              <p className="font-mono text-[10px] text-[#404040]">
                {formatInr(summary.projectedAnnualSavingsInr)}/yr
              </p>
            </div>

            <div className="border-2 border-[#0A0A0A] bg-white p-3">
              <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                Investment / Payback
              </p>
              <p className="mt-1 tabular-nums-mono text-xl font-bold">
                {formatInr(summary.totalInvestmentInr)}
              </p>
              <p className="font-mono text-[10px] text-[#404040]">
                {summary.combinedPaybackMonths === 0
                  ? "Immediate payback"
                  : summary.combinedPaybackMonths !== null
                    ? `${summary.combinedPaybackMonths} mo payback`
                    : "Select actions"}
              </p>
            </div>
          </div>
        </div>

        {/* Phased Checklist */}
        <div className="space-y-4">
          {summary.phases.map((phase) => {
            if (phase.actions.length === 0) return null;
            return (
              <div key={phase.id} className="border-2 border-[#0A0A0A] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0A0A0A] bg-[#F4F1EA] px-4 py-2.5">
                  <div>
                    <h3 className="font-display text-sm font-bold uppercase tracking-tight">
                      {phase.title}
                    </h3>
                    <p className="font-mono text-[11px] text-[#404040]">{phase.subtitle}</p>
                  </div>
                  <span className="border border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[10px] font-bold">
                    {phase.actions.filter((a) => appliedActionIds.includes(a.id)).length}/
                    {phase.actions.length} SELECTED
                  </span>
                </div>

                <div className="divide-y divide-[#0A0A0A]/20">
                  {phase.actions.map((act) => {
                    const checked = appliedActionIds.includes(act.id);
                    const isCustom = customPlanActions.some((c) => c.id === act.id);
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
                            <p className="font-display text-sm font-bold text-[#0A0A0A]">
                              {act.title}
                            </p>
                            <p className="text-xs leading-relaxed text-[#404040]">
                              {act.explanation}
                            </p>
                            <p className="font-mono text-[10px] text-[#404040]">
                              {act.assumptionNote}
                            </p>
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-3 pl-8 sm:pl-0">
                          <div className="text-left sm:text-right font-mono text-xs">
                            <p className="font-bold text-[#22C55E]">
                              +{formatInr(act.projectedMonthlySavingsInr)}/mo
                            </p>
                            <p className="text-[10px] text-[#404040]">
                              {act.investmentInr === 0
                                ? "₹0 cost"
                                : `Cost ${formatInr(act.investmentInr)}`}
                              {act.paybackMonths && act.paybackMonths > 0
                                ? ` · ${act.paybackMonths}m`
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
                Add Your Own Action to Plan
              </button>

              <Link
                href="/report"
                className="btn-volt inline-flex items-center gap-2 px-5 py-2.5 text-xs"
              >
                <FileText className="h-4 w-4" />
                Finalize in Audit Report ({summary.selectedActions.length} Selected)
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
                  Action Title *
                </label>
                <input
                  type="text"
                  required
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. Put timer on lobby signboard"
                  className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                  Cost (₹)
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
                  Est. Savings (₹/mo)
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
                  Note (Opt)
                </label>
                <input
                  type="text"
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="e.g. Off 11pm–6am"
                  className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 sm:col-span-12">
                <button
                  type="button"
                  onClick={() => setShowCustomForm(false)}
                  className="btn-secondary px-3 py-1.5 text-xs uppercase"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-volt px-4 py-1.5 text-xs">
                  Add to Plan
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

"use client";

import { useState } from "react";
import { Wallet, CheckCircle2 } from "lucide-react";
import { buildBudgetPlan, type BudgetPlanOption } from "@/lib/simulation/hotel-savings-lab";
import { formatInr } from "@/lib/calculations/format";
import type { ConservationAction } from "@/types";

interface BudgetPlannerProps {
  availableActions: ConservationAction[];
  onApplyPlan: (plan: BudgetPlanOption) => void;
}

const PRESETS = [0, 5000, 10000, 25000, 50000];

export function BudgetPlanner({ availableActions, onApplyPlan }: BudgetPlannerProps) {
  const [budget, setBudget] = useState<number>(0);

  const basicPlan = buildBudgetPlan(0, availableActions, "Basic (₹0)");
  const balancedPlan = buildBudgetPlan(10000, availableActions, "Balanced (≤ ₹10k)");
  const advancedPlan = buildBudgetPlan(50000, availableActions, "Advanced (≤ ₹50k)");
  const customPlan = buildBudgetPlan(budget, availableActions, `Selected (≤ ${formatInr(budget)})`);

  return (
    <section className="card-brutal overflow-hidden bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0A0A0A] bg-[#22C55E] px-5 py-3">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-[#0A0A0A]" />
          <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
            Phase 10 · Budget-Based Savings Planner
          </h2>
        </div>
        <span className="border-2 border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
          Zero-Cost Actions First · No AI Calls
        </span>
      </div>

      <div className="space-y-5 p-5">
        {/* Preset & Custom Budget Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setBudget(p)}
              className={`border-2 border-[#0A0A0A] px-3 py-1.5 font-mono text-xs font-bold ${
                budget === p
                  ? "bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A]"
                  : "bg-white hover:bg-[#F4F1EA]"
              }`}
            >
              {formatInr(p)}
            </button>
          ))}
          <div className="flex items-center gap-1.5 border-2 border-[#0A0A0A] bg-[#F4F1EA] px-2.5 py-1">
            <span className="font-mono text-[11px] font-bold">Custom ₹</span>
            <input
              type="number"
              min={0}
              step={1000}
              value={budget}
              onChange={(e) => setBudget(Math.max(0, Number(e.target.value) || 0))}
              className="w-24 border border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-xs font-bold"
            />
          </div>
        </div>

        {/* Tier Comparison Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[basicPlan, balancedPlan, advancedPlan].map((plan) => (
            <div
              key={plan.id}
              className={`card-brutal flex flex-col justify-between p-4 ${
                plan.maxBudgetInr === budget ? "bg-[#FFF3C4]" : "bg-white"
              }`}
            >
              <div className="space-y-2">
                <p className="font-display text-sm font-bold uppercase">{plan.tierLabel}</p>
                <div className="space-y-1 font-mono text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#404040]">Investment:</span>
                    <span className="font-bold">{formatInr(plan.totalInvestmentInr)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#404040]">Est. Monthly:</span>
                    <span className="font-bold text-[#22C55E]">
                      {formatInr(plan.projectedMonthlySavingsInr)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#404040]">Est. Annual:</span>
                    <span className="font-bold">{formatInr(plan.projectedAnnualSavingsInr)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#404040]">Payback:</span>
                    <span className="font-bold">
                      {plan.paybackMonths === 0
                        ? "Immediate"
                        : plan.paybackMonths !== null
                          ? `${plan.paybackMonths} mo`
                          : "—"}
                    </span>
                  </div>
                </div>
                <ul className="border-t border-[#0A0A0A]/20 pt-2 space-y-1 text-[11px]">
                  {plan.actions.map((a) => (
                    <li key={a.id} className="flex items-start gap-1">
                      <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#22C55E]" />
                      <span>{a.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onApplyPlan(plan)}
                className="btn-volt mt-4 w-full py-2 text-xs"
              >
                Apply {plan.tierLabel.split(" ")[0]} Plan
              </button>
            </div>
          ))}
        </div>

        {/* Custom Budget Readout if not matching presets */}
        {!PRESETS.includes(budget) || (budget !== 0 && budget !== 10000 && budget !== 50000) ? (
          <div className="flex flex-wrap items-center justify-between gap-4 border-2 border-[#0A0A0A] bg-[#F4F1EA] p-4 font-mono text-xs">
            <div>
              <p className="font-bold uppercase">{customPlan.tierLabel}</p>
              <p className="mt-0.5 text-[#404040]">
                {customPlan.actions.length} actions fit · Invest{" "}
                <strong>{formatInr(customPlan.totalInvestmentInr)}</strong> · Est.{" "}
                <strong>{formatInr(customPlan.projectedMonthlySavingsInr)}/mo</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onApplyPlan(customPlan)}
              className="btn-volt px-4 py-2 text-xs"
            >
              Apply Custom Plan
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, CheckCircle2, Wallet, Plus, Minus } from "lucide-react";
import { calculatePayback } from "@/lib/calculations/savings";
import type { ConservationAction } from "@/types";

interface SavingsRevealProps {
  /** Active during 12s - 16s */
  active: boolean;
  actions: ConservationAction[];
  selectedIds: string[];
  onToggleAction: (id: string) => void;
  monthlySavingsInr: number;
  annualSavingsInr: number;
  investmentCostInr: number;
}

export function SavingsReveal({
  active,
  actions,
  selectedIds,
  onToggleAction,
  monthlySavingsInr,
  annualSavingsInr,
  investmentCostInr,
}: SavingsRevealProps) {
  const [displayedMonthly, setDisplayedMonthly] = useState(0);

  useEffect(() => {
    if (!active) {
      setDisplayedMonthly(0);
      return;
    }

    const startVal = displayedMonthly;
    const targetVal = Math.round(monthlySavingsInr);
    const duration = 650;
    const start = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayedMonthly(Math.round(startVal + (targetVal - startVal) * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, monthlySavingsInr]);

  if (!active) return null;

  const payback = calculatePayback(investmentCostInr, monthlySavingsInr);
  const paybackLabel =
    investmentCostInr === 0
      ? "Immediate (₹0)"
      : payback.paybackMonths !== null
      ? `${payback.paybackMonths} mo`
      : "—";

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
      {/* Expanding Circular Energy Wave */}
      <motion.div
        initial={{ scale: 0.2, opacity: 0.85 }}
        animate={{ scale: 2.2, opacity: 0 }}
        transition={{ duration: 1.5, ease: "easeOut" }}
        className="absolute h-52 w-52 rounded-full border-4 border-[#20C878]"
      />

      {/* Merged Savings + Savings Wallet Card */}
      <motion.div
        initial={{ scale: 0.82, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 210, damping: 18 }}
        className="pointer-events-auto relative flex w-[840px] flex-col rounded-3xl border-[4px] border-[#111111] bg-[#F4F1E8] p-6 shadow-[12px_12px_0px_#111111]"
      >
        {/* Top Row: Savings Badge + Wallet Summary */}
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 rounded-full border-2 border-[#111111] bg-[#20C878] px-4 py-1.5 shadow-[3px_3px_0px_#111111]">
            <CheckCircle2 className="h-4 w-4 text-[#111111]" />
            <span className="font-mono text-xs font-black tracking-wider text-[#111111]">
              STAGE 04 · SAVINGS & WALLET
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-full border-2 border-[#111111] bg-[#FFD719] px-3.5 py-1 shadow-[2px_2px_0px_#111111]">
            <Wallet className="h-4 w-4 text-[#111111]" />
            <span className="font-mono text-[11px] font-black text-[#111111]">
              {selectedIds.length} / {actions.length} APPLIED
            </span>
          </div>
        </div>

        {/* 2-Column Body: Left = Recommendations, Right = Animated Savings Wallet */}
        <div className="grid grid-cols-[1.25fr_1fr] gap-5">
          {/* Recommendations List with Apply / Remove */}
          <div className="space-y-2.5">
            <div className="font-mono text-[11px] font-black uppercase text-[#111111]/70">
              RECOMMENDED ACTIONS (CLICK TO APPLY / REMOVE)
            </div>
            {actions.map((act, idx) => {
              const isApplied = selectedIds.includes(act.id);
              return (
                <motion.button
                  key={act.id}
                  type="button"
                  onClick={() => onToggleAction(act.id)}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.12 }}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border-[3px] border-[#111111] px-4 py-2.5 text-left shadow-[4px_4px_0px_#111111] transition-colors ${
                    isApplied ? "bg-[#ECFDF5]" : "bg-white hover:bg-[#FFFDF7]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] ${
                        isApplied ? "bg-[#20C878]" : "bg-[#F4F1E8]"
                      }`}
                    >
                      {isApplied ? (
                        <Check className="h-3.5 w-3.5 stroke-[3] text-[#111111]" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 text-[#111111]" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-mono text-xs font-black uppercase text-[#111111]">
                        {act.title}
                      </div>
                      <div className="font-mono text-[10px] font-bold text-[#111111]/65">
                        Cost: ₹{Math.round(act.investmentInr).toLocaleString("en-IN")} ·{" "}
                        {Math.round(act.estimatedMonthlyKwhReduction)} kWh/mo
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-xs font-black text-[#20C878]">
                      +₹{Math.round(act.projectedMonthlySavingsInr).toLocaleString("en-IN")}/mo
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#111111] px-2 py-0.5 font-mono text-[10px] font-black uppercase ${
                        isApplied
                          ? "bg-white text-[#111111]"
                          : "bg-[#FFD719] text-[#111111]"
                      }`}
                    >
                      {isApplied ? (
                        <>
                          <Minus className="h-2.5 w-2.5" />
                          Remove
                        </>
                      ) : (
                        <>
                          <Plus className="h-2.5 w-2.5" />
                          Apply
                        </>
                      )}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Animated Savings Wallet Balance & Payback Metrics */}
          <div className="flex flex-col justify-between rounded-2xl border-[3px] border-[#111111] bg-white p-5 shadow-[6px_6px_0px_#111111]">
            <div>
              <div className="font-mono text-[10px] font-black uppercase text-[#111111]/65">
                SAVINGS WALLET BALANCE (MONTHLY)
              </div>
              <motion.div
                key={monthlySavingsInr}
                initial={{ scale: 1.05 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.25 }}
                className="mt-1 flex items-baseline gap-1.5 font-mono text-4xl font-black tracking-tight text-[#111111]"
              >
                <span>₹{displayedMonthly.toLocaleString("en-IN")}</span>
                <span className="text-base font-bold text-[#20C878]">/MO</span>
              </motion.div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t-2 border-dashed border-[#111111]/20 pt-3">
              <div className="rounded-xl border-2 border-[#111111] bg-[#ECFDF5] p-2.5">
                <div className="font-mono text-[9px] font-black uppercase text-[#111111]/65">
                  PROJECTED ANNUAL
                </div>
                <div className="mt-0.5 font-mono text-sm font-black text-[#111111]">
                  ₹{Math.round(annualSavingsInr).toLocaleString("en-IN")}/yr
                </div>
              </div>

              <div className="rounded-xl border-2 border-[#111111] bg-[#FFD719]/40 p-2.5">
                <div className="font-mono text-[9px] font-black uppercase text-[#111111]/65">
                  INVESTMENT COST
                </div>
                <div className="mt-0.5 font-mono text-sm font-black text-[#111111]">
                  ₹{Math.round(investmentCostInr).toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between rounded-xl border-2 border-[#111111] bg-[#F4F1E8] px-3 py-2">
              <span className="font-mono text-[10px] font-black uppercase text-[#111111]/70">
                EST. PAYBACK PERIOD
              </span>
              <span className="font-mono text-xs font-black text-[#111111]">
                {paybackLabel}
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

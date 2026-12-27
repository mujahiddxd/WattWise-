"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Zap, Leaf, Trees, Activity, IndianRupee } from "lucide-react";
import { estimateCarbonImpact } from "@/lib/calculations/climate";

interface ImpactDashboardStageProps {
  /** Active during 16s - 20s */
  active: boolean;
  monthlyKwhSavings: number;
  monthlySavingsInr: number;
  annualSavingsInr: number;
}

const CHART_MONTHS = [
  { label: "M1", factor: 0.45 },
  { label: "M2", factor: 0.62 },
  { label: "M3", factor: 0.74 },
  { label: "M4", factor: 0.85 },
  { label: "M5", factor: 0.93 },
  { label: "M6", factor: 1.0 },
];

export function ImpactDashboardStage({
  active,
  monthlyKwhSavings,
  monthlySavingsInr,
  annualSavingsInr,
}: ImpactDashboardStageProps) {
  const [animMonthlyInr, setAnimMonthlyInr] = useState(0);
  const [animAnnualInr, setAnimAnnualInr] = useState(0);
  const [animAnnualKwh, setAnimAnnualKwh] = useState(0);
  const [animCo2Kg, setAnimCo2Kg] = useState(0);
  const [animTrees, setAnimTrees] = useState(0);

  const annualKwh = Math.round(monthlyKwhSavings * 12);
  const annualCarbon = estimateCarbonImpact(annualKwh);
  const targetCo2Kg = Math.round(annualCarbon.kgCo2);
  const targetTrees = annualKwh > 0 ? Math.max(1, Math.round(annualCarbon.kgCo2 / 21)) : 0;

  useEffect(() => {
    if (!active) {
      setAnimMonthlyInr(0);
      setAnimAnnualInr(0);
      setAnimAnnualKwh(0);
      setAnimCo2Kg(0);
      setAnimTrees(0);
      return;
    }

    const duration = 1600;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimMonthlyInr(Math.round(monthlySavingsInr * eased));
      setAnimAnnualInr(Math.round(annualSavingsInr * eased));
      setAnimAnnualKwh(Math.round(annualKwh * eased));
      setAnimCo2Kg(Math.round(targetCo2Kg * eased));
      setAnimTrees(Math.round(targetTrees * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, monthlySavingsInr, annualSavingsInr, annualKwh, targetCo2Kg, targetTrees]);

  if (!active) return null;

  const kwhPct = Math.min(100, Math.max(22, Math.round((monthlyKwhSavings / 1500) * 100)));
  const co2Pct = Math.min(100, Math.max(24, Math.round((targetCo2Kg / 12000) * 100)));
  const treePct = Math.min(100, Math.max(26, Math.round((targetTrees / 500) * 100)));

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
      <motion.div
        initial={{ scale: 0.88, opacity: 0, y: 18 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 210, damping: 18 }}
        className="pointer-events-auto relative flex w-[860px] flex-col rounded-3xl border-[4px] border-[#111111] bg-[#F4F1E8] p-6 shadow-[12px_12px_0px_#111111]"
      >
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 rounded-full border-2 border-[#111111] bg-[#3985F5] px-4 py-1.5 text-white shadow-[3px_3px_0px_#111111]">
            <Activity className="h-4 w-4" />
            <span className="font-mono text-xs font-black tracking-wider">
              STAGE 05 · IMPACT DASHBOARD
            </span>
          </div>
          <motion.span
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 1.3, duration: 0.35 }}
            className="rounded-full border-2 border-[#111111] bg-[#20C878] px-3 py-1 font-mono text-[11px] font-black text-[#111111]"
          >
            LIVE IMPACT METRICS
          </motion.span>
        </div>

        {/* Financial Counters Row */}
        <div className="mb-4 grid grid-cols-2 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="flex items-center justify-between rounded-2xl border-[3px] border-[#111111] bg-white px-5 py-3 shadow-[4px_4px_0px_#111111]"
          >
            <div>
              <div className="font-mono text-[10px] font-black uppercase text-[#111111]/65">
                MONTHLY FINANCIAL SAVINGS
              </div>
              <div className="mt-0.5 font-mono text-3xl font-black text-[#111111]">
                ₹{animMonthlyInr.toLocaleString("en-IN")}
                <span className="text-sm font-bold text-[#20C878]">/MO</span>
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111111] bg-[#FFD719]">
              <IndianRupee className="h-5 w-5 text-[#111111]" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="flex items-center justify-between rounded-2xl border-[3px] border-[#111111] bg-[#20C878] px-5 py-3 shadow-[4px_4px_0px_#111111]"
          >
            <div>
              <div className="font-mono text-[10px] font-black uppercase text-[#111111]/80">
                ANNUAL PROJECTED SAVINGS
              </div>
              <div className="mt-0.5 font-mono text-3xl font-black text-[#111111]">
                ₹{animAnnualInr.toLocaleString("en-IN")}
                <span className="text-sm font-bold text-[#111111]/80">/YR</span>
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111111] bg-white">
              <Activity className="h-5 w-5 text-[#111111]" />
            </div>
          </motion.div>
        </div>

        {/* Bottom Grid: 3 Impact Cards + Progressive 6-Month Chart */}
        <div className="grid grid-cols-[1fr_1fr_1fr_1.15fr] gap-3">
          {/* Electricity Units Saved */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="flex flex-col justify-between rounded-2xl border-[3px] border-[#111111] bg-white p-3.5 shadow-[4px_4px_0px_#111111]"
          >
            <div>
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#111111] bg-[#3985F5] text-white">
                <Zap className="h-4 w-4" />
              </div>
              <div className="font-mono text-[9px] font-black uppercase text-[#111111]/65">
                UNITS SAVED / YR
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-[#111111]">
                {animAnnualKwh.toLocaleString("en-IN")} kWh
              </div>
              <div className="font-mono text-[10px] font-bold text-[#111111]/60">
                {Math.round(monthlyKwhSavings)} kWh/mo
              </div>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full border-2 border-[#111111] bg-[#F4F1E8]">
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: `${kwhPct}%` }}
                transition={{ duration: 1.2, delay: 0.45, ease: "easeOut" }}
                className="h-full bg-[#3985F5]"
              />
            </div>
          </motion.div>

          {/* CO2 Avoided */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.42 }}
            className="flex flex-col justify-between rounded-2xl border-[3px] border-[#111111] bg-white p-3.5 shadow-[4px_4px_0px_#111111]"
          >
            <div>
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#111111] bg-[#20C878]">
                <Leaf className="h-4 w-4 text-[#111111]" />
              </div>
              <div className="font-mono text-[9px] font-black uppercase text-[#111111]/65">
                CO₂ AVOIDED / YR
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-[#111111]">
                {animCo2Kg.toLocaleString("en-IN")} kg
              </div>
              <div className="font-mono text-[10px] font-bold text-[#111111]/60">
                0.675 kg CO₂/kWh
              </div>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full border-2 border-[#111111] bg-[#F4F1E8]">
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: `${co2Pct}%` }}
                transition={{ duration: 1.2, delay: 0.55, ease: "easeOut" }}
                className="h-full bg-[#20C878]"
              />
            </div>
          </motion.div>

          {/* Trees Equivalent */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.54 }}
            className="flex flex-col justify-between rounded-2xl border-[3px] border-[#111111] bg-white p-3.5 shadow-[4px_4px_0px_#111111]"
          >
            <div>
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#111111] bg-[#FFD719]">
                <Trees className="h-4 w-4 text-[#111111]" />
              </div>
              <div className="font-mono text-[9px] font-black uppercase text-[#111111]/65">
                TREES / YEAR
              </div>
              <div className="mt-0.5 font-mono text-xl font-black text-[#111111]">
                {animTrees.toLocaleString("en-IN")}
              </div>
              <div className="font-mono text-[10px] font-bold text-[#111111]/60">
                ~21 kg CO₂/tree
              </div>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full border-2 border-[#111111] bg-[#F4F1E8]">
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: `${treePct}%` }}
                transition={{ duration: 1.2, delay: 0.65, ease: "easeOut" }}
                className="h-full bg-[#FFD719]"
              />
            </div>
          </motion.div>

          {/* Animated Cumulative Savings Chart */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.65 }}
            className="flex flex-col justify-between rounded-2xl border-[3px] border-[#111111] bg-white p-3.5 shadow-[4px_4px_0px_#111111]"
          >
            <div className="font-mono text-[9px] font-black uppercase text-[#111111]/65">
              CUMULATIVE ENERGY IMPACT
            </div>
            <div className="mt-2 flex h-24 items-end gap-1.5">
              {CHART_MONTHS.map((bar, i) => (
                <div key={bar.label} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex h-16 w-full items-end overflow-hidden rounded-t-md border border-[#111111]/25 bg-[#F4F1E8]">
                    <motion.div
                      initial={{ height: "0%" }}
                      animate={{ height: `${Math.round(bar.factor * 100)}%` }}
                      transition={{
                        duration: 0.65,
                        delay: 0.75 + i * 0.12,
                        ease: "easeOut",
                      }}
                      className="w-full bg-[#20C878]"
                    />
                  </div>
                  <span className="font-mono text-[8px] font-black text-[#111111]/65">
                    {bar.label}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  FileCheck2,
  FileDown,
  CheckCircle2,
  Sparkles,
  Zap,
  Leaf,
  ShieldCheck,
} from "lucide-react";
import { estimateCarbonImpact } from "@/lib/calculations/climate";

interface FinalImpactReportStageProps {
  /** Active during 20s - 24s */
  active: boolean;
  currentBillInr: number;
  totalBillDifferenceInr: number;
  monthlySavingsInr: number;
  annualSavingsInr: number;
  monthlyKwhSavings: number;
}

export function FinalImpactReportStage({
  active,
  currentBillInr,
  totalBillDifferenceInr,
  monthlySavingsInr,
  annualSavingsInr,
  monthlyKwhSavings,
}: FinalImpactReportStageProps) {
  if (!active) return null;

  const annualKwh = Math.round(monthlyKwhSavings * 12);
  const annualCarbon = estimateCarbonImpact(annualKwh);
  const annualTrees =
    annualKwh > 0 ? Math.max(1, Math.round(annualCarbon.kgCo2 / 21)) : 0;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
      {/* 1. Report document entering the workspace */}
      <motion.div
        initial={{ scale: 0.85, opacity: 0, y: 34 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 18 }}
        className="pointer-events-auto relative flex w-[760px] flex-col rounded-3xl border-[4px] border-[#111111] bg-[#F4F1E8] p-6 shadow-[12px_12px_0px_#111111]"
      >
        {/* Header + 6. Verification Status Stamp */}
        <div className="mb-4 flex items-center justify-between border-b-[3px] border-[#111111] pb-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#111111] bg-[#20C878] shadow-[3px_3px_0px_#111111]">
              <FileCheck2 className="h-6 w-6 text-[#111111]" />
            </div>
            <div>
              <div className="font-mono text-[10px] font-black uppercase text-[#111111]/65">
                STAGE 06 · AUDIT & IMPACT REPORT
              </div>
              <div className="font-mono text-base font-black uppercase text-[#111111]">
                WATTWISE FINAL REPORT
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Verification Stamp */}
            <motion.div
              initial={{ scale: 1.7, rotate: -14, opacity: 0 }}
              animate={{ scale: 1, rotate: -2, opacity: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 16, delay: 1.75 }}
              className="flex items-center gap-1 rounded-lg border-2 border-[#111111] bg-[#FFD719] px-3 py-1 font-mono text-[11px] font-black text-[#111111] shadow-[2px_2px_0px_#111111]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>VERIFIED</span>
            </motion.div>

            {/* 7. REPORT GENERATED Confirmation */}
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 280, damping: 16, delay: 2.05 }}
              className="flex items-center gap-1.5 rounded-full border-2 border-[#111111] bg-[#20C878] px-3 py-1 font-mono text-[11px] font-black text-[#111111]"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>REPORT GENERATED</span>
            </motion.div>
          </div>
        </div>

        {/* 2. Investigation Summary Assembling */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, delay: 0.3 }}
          className="mb-3 flex items-center justify-between rounded-2xl border-[3px] border-[#111111] bg-white px-4 py-2.5 shadow-[4px_4px_0px_#111111]"
        >
          <span className="font-mono text-xs font-black uppercase text-[#111111]">
            INVESTIGATION SUMMARY
          </span>
          <span className="font-mono text-xs font-bold text-[#111111]/80">
            Bill ₹{Math.round(currentBillInr).toLocaleString("en-IN")} (+₹
            {Math.round(totalBillDifferenceInr).toLocaleString("en-IN")} spike audited)
          </span>
        </motion.div>

        {/* 3. Financial Savings + 4. Energy Impact Chart + 5. Environmental Impact */}
        <div className="grid grid-cols-3 gap-3">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.6 }}
            className="rounded-2xl border-[3px] border-[#111111] bg-white p-3.5 shadow-[4px_4px_0px_#111111]"
          >
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#111111] bg-[#FFD719]">
                <Sparkles className="h-3.5 w-3.5 text-[#111111]" />
              </span>
              <span className="font-mono text-[10px] font-black uppercase text-[#111111]">
                FINANCIAL SAVINGS
              </span>
            </div>
            <div className="font-mono text-lg font-black text-[#111111]">
              ₹{Math.round(monthlySavingsInr).toLocaleString("en-IN")}/mo
            </div>
            <div className="font-mono text-[11px] font-bold text-[#20C878]">
              ₹{Math.round(annualSavingsInr).toLocaleString("en-IN")}/yr projected
            </div>
          </motion.div>

          {/* 4. Energy Impact Charts Loading */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.95 }}
            className="rounded-2xl border-[3px] border-[#111111] bg-white p-3.5 shadow-[4px_4px_0px_#111111]"
          >
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#111111] bg-[#3985F5] text-white">
                <Zap className="h-3.5 w-3.5" />
              </span>
              <span className="font-mono text-[10px] font-black uppercase text-[#111111]">
                ENERGY IMPACT
              </span>
            </div>
            <div className="font-mono text-lg font-black text-[#111111]">
              {annualKwh.toLocaleString("en-IN")} kWh/yr
            </div>
            <div className="mt-1.5 flex items-end gap-1">
              {[45, 70, 58, 86, 100].map((h, i) => (
                <div
                  key={i}
                  className="flex h-5 flex-1 items-end overflow-hidden rounded-sm border border-[#111111]/20 bg-[#F4F1E8]"
                >
                  <motion.div
                    initial={{ height: "0%" }}
                    animate={{ height: `${h}%` }}
                    transition={{ duration: 0.45, delay: 1.05 + i * 0.08 }}
                    className="w-full bg-[#3985F5]"
                  />
                </div>
              ))}
            </div>
          </motion.div>

          {/* 5. Environmental Impact Section */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 1.3 }}
            className="rounded-2xl border-[3px] border-[#111111] bg-white p-3.5 shadow-[4px_4px_0px_#111111]"
          >
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#111111] bg-[#20C878]">
                <Leaf className="h-3.5 w-3.5 text-[#111111]" />
              </span>
              <span className="font-mono text-[10px] font-black uppercase text-[#111111]">
                ENVIRONMENTAL
              </span>
            </div>
            <div className="font-mono text-lg font-black text-[#111111]">
              {Math.round(annualCarbon.kgCo2).toLocaleString("en-IN")} kg CO₂
            </div>
            <div className="font-mono text-[11px] font-bold text-[#111111]/70">
              ≈ {annualTrees.toLocaleString("en-IN")} trees / year
            </div>
          </motion.div>
        </div>

        {/* 7. PDF-Ready Completion Bar & Actual Report / PDF Link */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 2.15 }}
          className="mt-4 flex items-center justify-between rounded-2xl border-[3px] border-[#111111] bg-[#FFD719] px-5 py-3 shadow-[5px_5px_0px_#111111]"
        >
          <div className="flex items-center gap-2.5">
            <motion.div
              animate={{ y: [0, 3, 0] }}
              transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
            >
              <FileDown className="h-5 w-5 text-[#111111]" />
            </motion.div>
            <span className="font-mono text-xs font-black uppercase text-[#111111]">
              WATTWISE_AUDIT_REPORT.PDF · READY
            </span>
          </div>
          <Link
            href="/report"
            className="rounded-xl border-2 border-[#111111] bg-white px-4 py-1.5 font-mono text-[11px] font-black uppercase text-[#111111] shadow-[2px_2px_0px_#111111] transition-transform hover:-translate-y-0.5"
          >
            OPEN & DOWNLOAD PDF →
          </Link>
        </motion.div>
      </motion.div>
    </div>
  );
}

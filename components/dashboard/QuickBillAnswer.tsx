"use client";

import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  TrendingUp,
  Zap,
  Lightbulb,
  IndianRupee,
  AlertTriangle,
  AlertCircle,
  Target,
} from "lucide-react";
import { formatInr, formatSignedPct } from "@/lib/calculations/format";
import type { AttributionResult, DetectedAnomaly, NormalizedBillRecord } from "@/types";

interface QuickBillAnswerProps {
  currentBill: NormalizedBillRecord;
  previousBill: NormalizedBillRecord;
  attribution: AttributionResult;
  anomalies?: DetectedAnomaly[];
}

export function QuickBillAnswer({
  currentBill,
  previousBill,
  attribution,
  anomalies = [],
}: QuickBillAnswerProps) {
  const totalDiff = attribution.totalBillDifferenceInr;
  const absTotal = Math.max(
    Math.abs(attribution.billingPeriodImpactInr) +
      Math.abs(attribution.usageIncreaseImpactInr) +
      Math.abs(attribution.tariffVarianceImpactInr),
    1
  );

  const daysPct = Math.round(
    (Math.abs(attribution.billingPeriodImpactInr) / absTotal) * 100
  );
  const usagePct = Math.round(
    (Math.abs(attribution.usageIncreaseImpactInr) / absTotal) * 100
  );
  const ratePct = Math.max(0, 100 - daysPct - usagePct);

  const extraDays = currentBill.billingDays - previousBill.billingDays;
  const subFindings = anomalies.filter((a) => a.isSubFinding);
  const demandExceeded =
    currentBill.sanctionedLoadKw !== undefined &&
    currentBill.maxDemandKw !== undefined &&
    currentBill.maxDemandKw > currentBill.sanctionedLoadKw;

  return (
    <section className="card-brutal-hero overflow-hidden bg-white">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 fill-[#0A0A0A] text-[#0A0A0A]" />
          <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
            Quick Answer · Why Your Bill Changed
          </h2>
        </div>
        <span className="border-2 border-[#0A0A0A] bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-[#0A0A0A]">
          {totalDiff >= 0 ? "+" : ""}
          {formatInr(totalDiff)} ({formatSignedPct(attribution.totalBillPctChange)})
        </span>
      </div>

      <div className="space-y-6 p-5 md:p-6">
        {/* 1. Before -> Breakpoint -> After Visual Timeline */}
        <div className="grid grid-cols-1 items-center gap-4 rounded-2xl border-2 border-[#0A0A0A] bg-[#F4F1EA] p-4 md:grid-cols-[1fr_minmax(180px,1.1fr)_1fr] md:p-5">
          <div className="rounded-xl border-2 border-[#0A0A0A] bg-white p-3.5 shadow-[3px_3px_0px_#0A0A0A]">
            <p className="font-mono text-[11px] font-bold uppercase text-[#404040]">
              Previous · {previousBill.billLabel}
            </p>
            <p className="mt-0.5 font-display text-3xl font-bold text-[#0A0A0A]">
              {formatInr(previousBill.totalBillInr)}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-3 font-mono text-xs text-[#404040]">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {previousBill.billingDays} days
              </span>
              <span className="inline-flex items-center gap-1">
                <Zap className="h-3.5 w-3.5" />
                {previousBill.dailyKwh} kWh/day
              </span>
            </p>
          </div>

          {/* Visual Arrow + Red Breakpoint Node */}
          <div className="flex items-center justify-center gap-0 py-1">
            <div className="hidden h-[3px] flex-1 bg-[#0A0A0A] md:block" />
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#0A0A0A] px-3.5 py-1.5 font-mono text-xs font-bold shadow-[3px_3px_0px_#0A0A0A] ${
                totalDiff > 0
                  ? "bg-[#FF4D4D] text-[#0A0A0A]"
                  : "bg-[#22C55E] text-[#0A0A0A]"
              }`}
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>
                {totalDiff >= 0 ? "+" : ""}
                {formatInr(totalDiff)}
              </span>
            </div>
            <div className="hidden h-[3px] flex-1 bg-[#0A0A0A] md:block" />
            <span className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A]">
              <ArrowRight className="h-4 w-4 text-[#0A0A0A]" />
            </span>
          </div>

          <div className="rounded-xl border-2 border-[#0A0A0A] bg-white p-3.5 shadow-[3px_3px_0px_#0A0A0A] md:text-right">
            <p className="font-mono text-[11px] font-bold uppercase text-[#404040]">
              Current · {currentBill.billLabel}
            </p>
            <p className="mt-0.5 font-display text-3xl font-bold text-[#0A0A0A]">
              {formatInr(currentBill.totalBillInr)}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-3 font-mono text-xs text-[#404040] md:justify-end">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {currentBill.billingDays} days
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-[#0A0A0A]">
                <TrendingUp className="h-3.5 w-3.5 text-[#FF4D4D]" />
                {currentBill.dailyKwh} kWh/day ({formatSignedPct(attribution.dailyKwhPctChange)})
              </span>
            </p>
          </div>
        </div>

        {/* 2. Visual Bill-Split Proportion Bar */}
        {totalDiff !== 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between font-mono text-xs font-bold uppercase text-[#404040]">
              <span>Where the {formatInr(Math.abs(totalDiff))} difference came from</span>
              <span>100% Accounted</span>
            </div>

            <div className="flex h-9 w-full overflow-hidden rounded-full border-2 border-[#0A0A0A] bg-[#F4F1EA] shadow-[2px_2px_0px_#0A0A0A]">
              {daysPct > 0 && (
                <div
                  style={{ width: `${daysPct}%` }}
                  className="flex items-center justify-center bg-[#FACC15] font-mono text-[11px] font-bold text-[#0A0A0A]"
                  title={`Extra Billing Days: ${formatInr(attribution.billingPeriodImpactInr)}`}
                >
                  {daysPct >= 15 ? `${daysPct}% Days` : ""}
                </div>
              )}
              {usagePct > 0 && (
                <div
                  style={{ width: `${usagePct}%` }}
                  className="flex items-center justify-center border-l-2 border-[#0A0A0A] bg-[#FF4D4D] font-mono text-[11px] font-bold text-[#0A0A0A]"
                  title={`Higher Daily Use: ${formatInr(attribution.usageIncreaseImpactInr)}`}
                >
                  {usagePct >= 15 ? `${usagePct}% Daily Use` : ""}
                </div>
              )}
              {ratePct > 0 && (
                <div
                  style={{ width: `${ratePct}%` }}
                  className="flex items-center justify-center border-l-2 border-[#0A0A0A] bg-[#3B82F6] font-mono text-[11px] font-bold text-white"
                  title={`Rate Change: ${formatInr(attribution.tariffVarianceImpactInr)}`}
                >
                  {ratePct >= 15 ? `${ratePct}% Rate` : ""}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. Visual Clues Row (rounded Neubrutalist cards with clear symbols) */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="flex items-start gap-3 rounded-xl border-2 border-[#0A0A0A] bg-[#FFFDF7] p-3.5 shadow-[3px_3px_0px_#0A0A0A]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#FACC15]">
              <Calendar className="h-4 w-4 text-[#0A0A0A]" />
            </span>
            <div>
              <p className="font-mono text-[11px] font-bold uppercase text-[#404040]">
                Billing Days ({extraDays >= 0 ? `+${extraDays}d` : `${extraDays}d`})
              </p>
              <p className="font-display text-lg font-bold text-[#0A0A0A]">
                {formatInr(attribution.billingPeriodImpactInr)}
              </p>
              <p className="text-xs text-[#404040]">
                {extraDays > 0
                  ? "Normal — bill covered more days."
                  : "Bill period length impact."}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border-2 border-[#0A0A0A] bg-[#FEF2F2] p-3.5 shadow-[3px_3px_0px_#0A0A0A]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#FF4D4D]">
              <TrendingUp className="h-4 w-4 text-[#0A0A0A]" />
            </span>
            <div>
              <p className="font-mono text-[11px] font-bold uppercase text-[#404040]">
                Daily Electricity Use
              </p>
              <p className="font-display text-lg font-bold text-[#0A0A0A]">
                {formatInr(attribution.usageIncreaseImpactInr)}
              </p>
              <p className="text-xs text-[#404040]">
                {attribution.usageIncreaseImpactInr > 0
                  ? `Using ${formatSignedPct(attribution.dailyKwhPctChange)} more per day.`
                  : "Daily usage stayed steady or dropped."}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border-2 border-[#0A0A0A] bg-[#EFF6FF] p-3.5 shadow-[3px_3px_0px_#0A0A0A]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#3B82F6]">
              <IndianRupee className="h-4 w-4 text-white" />
            </span>
            <div>
              <p className="font-mono text-[11px] font-bold uppercase text-[#404040]">
                Electricity Rate Change
              </p>
              <p className="font-display text-lg font-bold text-[#0A0A0A]">
                {formatInr(attribution.tariffVarianceImpactInr)}
              </p>
              <p className="text-xs text-[#404040]">
                {attribution.tariffVarianceImpactInr === 0
                  ? "Same rate per unit as last month."
                  : "Per-unit tariff rate shifted."}
              </p>
            </div>
          </div>
        </div>

        {/* Spotted Clues Strip (overnight jump, unoccupied ACs, or demand breach) */}
        {(subFindings.length > 0 || demandExceeded) && (
          <div className="flex flex-wrap items-center gap-2 border-2 border-[#0A0A0A] bg-[#FFF3C4] px-3.5 py-2.5 font-mono text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold uppercase text-[#0A0A0A]">
              <AlertTriangle className="h-3.5 w-3.5 text-[#FF4D4D]" />
              Clues Spotted:
            </span>
            {subFindings.map((sf) => (
              <span
                key={sf.id}
                className="border border-[#0A0A0A] bg-white px-2 py-0.5 text-[11px] font-bold"
              >
                {sf.title}
                {sf.affectedRoomNumbers && sf.affectedRoomNumbers.length > 0
                  ? ` (${sf.affectedRoomNumbers.join(", ")})`
                  : ""}
              </span>
            ))}
            {demandExceeded && (
              <span className="border border-[#0A0A0A] bg-[#FF4D4D]/20 px-2 py-0.5 text-[11px] font-bold">
                Max Demand {currentBill.maxDemandKw} kW &gt; Sanctioned {currentBill.sanctionedLoadKw} kW
              </span>
            )}
          </div>
        )}

        {/* 4. Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0A0A0A]/15 pt-4">
          <p className="inline-flex items-center gap-2 text-sm text-[#404040]">
            <Lightbulb className="h-4 w-4 text-[#A855F7]" />
            <span>
              Next: Tell our AI about your building &amp; equipment to pinpoint what caused the{" "}
              <strong>{formatInr(attribution.usageIncreaseImpactInr)}</strong> jump.
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/savings"
              className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase"
            >
              <Target className="h-3.5 w-3.5" />
              Draft Savings Plan
            </Link>
            <Link
              href="/investigation"
              className="btn-volt inline-flex items-center gap-2 px-5 py-2.5 text-sm"
            >
              Describe Building &amp; Ask AI
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

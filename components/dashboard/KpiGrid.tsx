"use client";

import { ExhibitBadge } from "@/components/ui/ExhibitBadge";
import { formatInr, formatSignedPct } from "@/lib/calculations/format";
import type { AttributionResult, NormalizedBillRecord } from "@/types";

interface KpiGridProps {
  currentBill: NormalizedBillRecord;
  previousBill?: NormalizedBillRecord;
  attribution: AttributionResult | null;
}

export function KpiGrid({ currentBill, previousBill, attribution }: KpiGridProps) {
  const cards = [
    {
      label: "Current Bill",
      value: formatInr(currentBill.totalBillInr),
      sub: `${currentBill.billLabel} · ${currentBill.totalKwh.toLocaleString("en-IN")} kWh`,
      strip: "border-t-[#FF4D4D]",
      exhibitId: attribution?.exhibitIds.currentBill,
    },
    {
      label: "Previous Bill",
      value: previousBill ? formatInr(previousBill.totalBillInr) : "—",
      sub: previousBill
        ? `${previousBill.billLabel} · ${previousBill.totalKwh.toLocaleString("en-IN")} kWh`
        : "No prior period",
      strip: "border-t-[#0A0A0A]",
      exhibitId: attribution?.exhibitIds.previousBill,
    },
    {
      label: "Additional Spend",
      value: attribution
        ? `${attribution.totalBillDifferenceInr >= 0 ? "+" : ""}${formatInr(attribution.totalBillDifferenceInr)}`
        : "—",
      sub: attribution
        ? `Reconciled: ${attribution.isReconciled ? "Exact match" : "Check delta"}`
        : "Upload ≥2 bills to compare",
      strip: attribution && attribution.totalBillDifferenceInr > 0 ? "border-t-[#FF4D4D]" : "border-t-[#22C55E]",
      exhibitId: attribution?.exhibitIds.totalDifference,
    },
    {
      label: "Bill Increase",
      value: attribution ? formatSignedPct(attribution.totalBillPctChange) : "—",
      sub: "Unnormalized total change",
      strip: "border-t-[#FB923C]",
      exhibitId: attribution?.exhibitIds.totalDifference,
    },
    {
      label: "Normalized Daily Change",
      value: attribution ? formatSignedPct(attribution.dailyKwhPctChange) : "—",
      sub: previousBill
        ? `${previousBill.dailyKwh} → ${currentBill.dailyKwh} kWh/day`
        : `${currentBill.dailyKwh} kWh/day`,
      strip: "border-t-[#A855F7]",
      exhibitId: attribution?.exhibitIds.usageIncreaseImpact,
    },
    {
      label: "Billing Duration",
      value: `${currentBill.billingDays} days`,
      sub: previousBill
        ? `${previousBill.billingDays} days prior (${currentBill.billingDays - previousBill.billingDays >= 0 ? "+" : ""}${currentBill.billingDays - previousBill.billingDays} d)`
        : `${currentBill.startDate} to ${currentBill.endDate}`,
      strip: "border-t-[#3B82F6]",
      exhibitId: attribution?.exhibitIds.billingPeriodImpact,
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Key electricity metrics">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`card-brutal border-t-[6px] ${card.strip} p-4 flex flex-col justify-between gap-2`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-[#404040]">
              {card.label}
            </span>
            {card.exhibitId && <ExhibitBadge id={card.exhibitId} />}
          </div>
          <div className="tabular-nums-mono text-3xl font-bold tracking-tight text-[#0A0A0A]">
            {card.value}
          </div>
          <p className="tabular-nums-mono text-xs text-[#404040]">{card.sub}</p>
        </div>
      ))}
    </section>
  );
}

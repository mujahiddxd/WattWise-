"use client";

import { ExhibitBadge } from "@/components/ui/ExhibitBadge";
import { useLanguageStore } from "@/store/languageStore";
import { APP_STRINGS } from "@/lib/i18n/strings";
import { formatInr, formatSignedPct } from "@/lib/calculations/format";
import type { AttributionResult, NormalizedBillRecord } from "@/types";

interface KpiGridProps {
  currentBill: NormalizedBillRecord;
  previousBill?: NormalizedBillRecord;
  attribution: AttributionResult | null;
}

export function KpiGrid({ currentBill, previousBill, attribution }: KpiGridProps) {
  const lang = useLanguageStore((s) => s.lang);
  const t = APP_STRINGS[lang].kpi;

  const cards = [
    {
      label: t.currentBill,
      value: formatInr(currentBill.totalBillInr),
      sub: `${currentBill.billLabel} · ${currentBill.totalKwh.toLocaleString("en-IN")} kWh`,
      strip: "border-t-[#FF4D4D]",
      exhibitId: attribution?.exhibitIds.currentBill,
    },
    {
      label: t.previousBill,
      value: previousBill ? formatInr(previousBill.totalBillInr) : "—",
      sub: previousBill
        ? `${previousBill.billLabel} · ${previousBill.totalKwh.toLocaleString("en-IN")} kWh`
        : t.noPriorPeriod,
      strip: "border-t-[#0A0A0A]",
      exhibitId: attribution?.exhibitIds.previousBill,
    },
    {
      label: t.additionalSpend,
      value: attribution
        ? `${attribution.totalBillDifferenceInr >= 0 ? "+" : ""}${formatInr(attribution.totalBillDifferenceInr)}`
        : "—",
      sub: attribution
        ? `${attribution.isReconciled ? t.reconciledMatch : lang === "hi" ? "अंतर जांचें" : "Check delta"}`
        : t.uploadTwoBills,
      strip: attribution && attribution.totalBillDifferenceInr > 0 ? "border-t-[#FF4D4D]" : "border-t-[#22C55E]",
      exhibitId: attribution?.exhibitIds.totalDifference,
    },
    {
      label: t.billIncrease,
      value: attribution ? formatSignedPct(attribution.totalBillPctChange) : "—",
      sub: t.unnormalizedNote,
      strip: "border-t-[#FB923C]",
      exhibitId: attribution?.exhibitIds.totalDifference,
    },
    {
      label: t.normalizedDailyChange,
      value: attribution ? formatSignedPct(attribution.dailyKwhPctChange) : "—",
      sub: previousBill
        ? `${previousBill.dailyKwh} → ${currentBill.dailyKwh} ${lang === "hi" ? "kWh/दिन" : "kWh/day"}`
        : `${currentBill.dailyKwh} ${lang === "hi" ? "kWh/दिन" : "kWh/day"}`,
      strip: "border-t-[#A855F7]",
      exhibitId: attribution?.exhibitIds.usageIncreaseImpact,
    },
    {
      label: t.billingDuration,
      value: `${currentBill.billingDays} ${t.daysWord}`,
      sub: previousBill
        ? `${previousBill.billingDays} ${t.daysWord} (${currentBill.billingDays - previousBill.billingDays >= 0 ? "+" : ""}${currentBill.billingDays - previousBill.billingDays} ${lang === "hi" ? "दिन" : "d"})`
        : `${currentBill.startDate} → ${currentBill.endDate}`,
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

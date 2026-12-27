"use client";

import { useEffect, useState } from "react";
import { Zap, AlertCircle } from "lucide-react";
import { useLanguageStore } from "@/store/languageStore";

interface MiniBillCard {
  month: string;
  amount: string;
  days: string;
  tiltClass: string;
  isAnomaly?: boolean;
}

const SIX_MONTH_BILL_CARDS: MiniBillCard[] = [
  { month: "Mar 2026", amount: "₹29,450", days: "31d", tiltClass: "-rotate-3 translate-y-1" },
  { month: "Apr 2026", amount: "₹29,400", days: "30d", tiltClass: "rotate-2 -translate-y-0.5" },
  { month: "May 2026", amount: "₹31,000", days: "31d", tiltClass: "-rotate-2 translate-y-1" },
  { month: "Jun 2026", amount: "₹29,700", days: "30d", tiltClass: "rotate-1 -translate-y-0.5" },
  { month: "Jul 2026", amount: "₹30,000", days: "30d", tiltClass: "-rotate-1 translate-y-0.5" },
  {
    month: "Aug 2026",
    amount: "₹42,000",
    days: "36d",
    tiltClass: "rotate-3 -translate-y-1",
    isAnomaly: true,
  },
];

interface SixMonthBillStackLoaderProps {
  onComplete: () => void;
}

/**
 * 1.5-second Rounded Neubrutalist "6-Month Bill Card Stack" loading sequence
 * triggered when entering the 6-Month Hotel Bill Demo.
 */
export function SixMonthBillStackLoader({ onComplete }: SixMonthBillStackLoaderProps) {
  const [augustHighlighted, setAugustHighlighted] = useState(false);
  const lang = useLanguageStore((s) => s.lang);
  const hi = lang === "hi";

  useEffect(() => {
    const highlightTimer = window.setTimeout(() => {
      setAugustHighlighted(true);
    }, 900);

    const completeTimer = window.setTimeout(() => {
      onComplete();
    }, 1550);

    return () => {
      window.clearTimeout(highlightTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div className="flex min-h-[72vh] items-center justify-center bg-[#F4F1EA] px-4 py-10">
      <div className="w-full max-w-3xl rounded-2xl border-[3px] border-[#0A0A0A] bg-white p-6 shadow-[4px_4px_0px_#0A0A0A] sm:p-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A]">
              <Zap className="h-4 w-4 fill-[#0A0A0A] text-[#0A0A0A]" />
            </span>
            <h1 className="font-display text-xl font-bold tracking-tight text-[#0A0A0A] sm:text-2xl">
              {hi ? "6 महीने के होटल बिल लोड हो रहे हैं..." : "Loading 6-Month Hotel Bills..."}
            </h1>
          </div>
          <span className="rounded-full border-2 border-[#0A0A0A] bg-[#FACC15] px-3 py-1 font-mono text-[11px] font-bold uppercase text-[#0A0A0A]">
            {hi ? "ग्रीनस्टे डेमो" : "GreenStay Demo"}
          </span>
        </div>

        {/* Fanned / Slightly Tilted 6-Card Row */}
        <div className="my-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6 md:gap-2.5">
          {SIX_MONTH_BILL_CARDS.map((card, idx) => {
            const isHighlighted = Boolean(card.isAnomaly && augustHighlighted);

            return (
              <div key={card.month} className={`relative pt-4 ${card.tiltClass}`}>
                {isHighlighted && (
                  <span className="absolute -top-1 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#0A0A0A] bg-[#FACC15] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A] animate-pulse">
                    +₹12,000 !
                  </span>
                )}

                <div
                  style={{ animationDelay: `${idx * 150}ms` }}
                  className={`bill-card-pop relative flex flex-col justify-between rounded-2xl border-2 border-[#0A0A0A] p-3 transition-colors duration-200 shadow-[4px_4px_0px_#0A0A0A] ${
                    isHighlighted
                      ? "bg-[#FF4D4D] text-[#0A0A0A] ring-2 ring-[#0A0A0A]"
                      : "bg-white text-[#0A0A0A]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-tight">
                      {card.month}
                    </span>
                    {isHighlighted && (
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#0A0A0A]" />
                    )}
                  </div>

                  <p className="mt-2 font-display text-lg font-bold leading-none tabular-nums-mono">
                    {card.amount}
                  </p>

                  <div className="mt-2 flex items-center justify-between">
                    <span
                      className={`rounded-full border border-[#0A0A0A] px-2 py-0.5 font-mono text-[10px] font-bold ${
                        isHighlighted ? "bg-white" : "bg-[#F4F1EA]"
                      }`}
                    >
                      {card.days}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Animated Progress Bar & Cycling Status */}
        <div className="space-y-2.5">
          <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#0A0A0A] bg-[#F4F1EA]">
            <div
              className={`bill-progress-fill h-full w-full rounded-full transition-colors duration-300 ${
                augustHighlighted ? "bg-[#FF4D4D]" : "bg-[#FACC15]"
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-xs font-bold text-[#0A0A0A]" aria-live="polite">
              {augustHighlighted
                ? hi
                  ? "अगस्त में +₹12,000 की बढ़ोतरी मिली!"
                  : "Spotted +₹12,000 jump in August!"
                : hi
                  ? "6 मासिक बिल पढ़े जा रहे हैं..."
                  : "Reading 6 monthly bills..."}
            </p>
            <button
              type="button"
              onClick={onComplete}
              className="rounded-full border-2 border-[#0A0A0A] bg-white px-3 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0A0A0A] hover:bg-[#F4F1EA]"
            >
              {hi ? "आगे बढ़ें →" : "Skip →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

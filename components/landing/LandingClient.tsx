"use client";

import Link from "next/link";
import {
  Zap,
  Upload,
  ArrowRight,
  AlertCircle,
  Calendar,
  TrendingUp,
  Sparkles,
  FileSpreadsheet,
  CheckCircle2,
} from "lucide-react";
import { formatInr, formatSignedPct } from "@/lib/calculations/format";
import { useInvestigationStore } from "@/store/investigationStore";
import { useLanguageStore } from "@/store/languageStore";
import { LANGUAGE_OPTIONS, UI_COPY } from "@/lib/i18n/translations";

interface LandingClientProps {
  previousBillInr: number;
  currentBillInr: number;
  totalBillDifferenceInr: number;
  previousBillDays: number;
  currentBillDays: number;
  billingPeriodImpactInr: number;
  usageIncreaseImpactInr: number;
  dailyKwhPctChange: number;
}

export function LandingClient({
  previousBillInr,
  currentBillInr,
  totalBillDifferenceInr,
  previousBillDays,
  currentBillDays,
  billingPeriodImpactInr,
  usageIncreaseImpactInr,
  dailyKwhPctChange,
}: LandingClientProps) {
  const language = useInvestigationStore((s) => s.language);
  const setLanguage = useInvestigationStore((s) => s.setLanguage);
  const copy = UI_COPY[language];

  const steps = [
    {
      num: "1",
      title: copy.step1Title,
      body: copy.step1Body,
      icon: FileSpreadsheet,
      bg: "bg-[#FACC15]",
    },
    {
      num: "2",
      title: copy.step2Title,
      body: copy.step2Body,
      icon: TrendingUp,
      bg: "bg-[#FF4D4D]",
    },
    {
      num: "3",
      title: copy.step3Title,
      body: copy.step3Body,
      icon: Sparkles,
      bg: "bg-[#22C55E]",
    },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      {/* Top Header with Language Switcher */}
      <header className="border-b-[3px] border-[#0A0A0A] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 md:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#0A0A0A] bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A]">
              <Zap className="h-5 w-5 fill-[#0A0A0A] text-[#0A0A0A]" />
            </span>
            <span className="font-display text-xl font-bold uppercase tracking-tight">
              WATTWISE
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="relative grid grid-cols-4 rounded-full border-2 border-[#0A0A0A] bg-[#F4F1EA] p-0.5 font-mono text-xs font-bold"
              role="group"
              aria-label="Choose language"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc((100%-4px)/4)] rounded-full bg-[#0A0A0A] transition-transform duration-200 ease-out"
                style={{
                  transform: `translateX(${Math.max(
                    0,
                    LANGUAGE_OPTIONS.findIndex((o) => o.code === language)
                  ) * 100}%)`,
                }}
              />
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    setLanguage(opt.code);
                    useLanguageStore.getState().setLang(opt.code === "hi" ? "hi" : "en");
                  }}
                  className={`relative z-10 w-[70px] rounded-full py-1 text-center transition-colors duration-200 ${
                    language === opt.code
                      ? "text-[#FACC15]"
                      : "text-[#404040] hover:text-[#0A0A0A]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <span className="hidden min-w-[240px] justify-center rounded-full border-2 border-[#0A0A0A] bg-[#F4F1EA] px-3 py-1 text-center font-mono text-[11px] font-bold uppercase sm:inline-flex">
              {copy.badge}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-16 px-4 py-12 md:px-6 md:py-16">
        {/* Hero */}
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#0A0A0A] bg-white px-3.5 py-1.5 font-mono text-xs font-bold uppercase shadow-[3px_3px_0px_#0A0A0A]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" />
              {copy.audiencePill}
            </div>

            <h1 className="font-display text-4xl font-bold uppercase leading-[1.06] tracking-tight md:text-6xl">
              {copy.heroTitle}
            </h1>

            <p className="max-w-lg text-lg leading-relaxed text-[#404040]">
              {copy.heroSubtitle}
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/dashboard?sample=1"
                className="btn-volt inline-flex items-center gap-2 px-6 py-3.5 text-sm"
              >
                {copy.tryDemo}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard?upload=1"
                className="btn-secondary inline-flex items-center gap-2 px-6 py-3.5 text-sm uppercase"
              >
                <Upload className="h-4 w-4" />
                {copy.uploadScan}
              </Link>
            </div>
          </div>

          {/* Electricity Bill Paper Receipt Preview Card */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-lg rounded-t-2xl border-[3px] border-b-0 border-[#0A0A0A] bg-[#FFFDF7] shadow-[6px_6px_0px_#0A0A0A]">
              {/* Bill Paper Top Header */}
              <div className="flex items-center justify-between border-b-2 border-dashed border-[#0A0A0A]/40 bg-[#FACC15] px-5 py-3 rounded-t-[13px]">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#0A0A0A]/80">
                    ELECTRICITY BILL · MTR-88412
                  </p>
                  <span className="font-display text-sm font-bold uppercase tracking-tight text-[#0A0A0A]">
                    {copy.samplePreview}
                  </span>
                </div>
                <span className="rounded-full border-2 border-[#0A0A0A] bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                  {copy.sixMonthCheck}
                </span>
              </div>

              <div className="space-y-4 p-5 md:p-6 font-mono">
                {/* Paper Ledger Metadata Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-[#0A0A0A]/25 pb-3 text-[11px] text-[#404040]">
                  <span>CONSUMER: <strong className="text-[#0A0A0A]">GS-MUM-1042</strong></span>
                  <span>READINGS: <strong className="text-[#0A0A0A]">24,955 → 29,155 kWh</strong></span>
                </div>

                {/* Before -> Red Breakpoint -> After Receipt Strip */}
                <div className="grid grid-cols-1 items-center gap-3 rounded-xl border-2 border-dashed border-[#0A0A0A]/40 bg-[#F4F1EA]/70 p-3.5 sm:grid-cols-[1fr_auto_1fr]">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-[#404040]">
                      {copy.lastBill} · {previousBillDays}d
                    </p>
                    <p className="font-display text-2xl font-bold text-[#0A0A0A]">
                      {formatInr(previousBillInr)}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-1">
                    <span className="inline-flex -rotate-2 items-center gap-1 rounded-full border-2 border-[#0A0A0A] bg-[#FF4D4D] px-3 py-1 text-xs font-bold text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A]">
                      <AlertCircle className="h-3.5 w-3.5" />+
                      {formatInr(totalBillDifferenceInr)}
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#FACC15]">
                      <ArrowRight className="h-3.5 w-3.5 text-[#0A0A0A]" />
                    </span>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-[10px] font-bold uppercase text-[#404040]">
                      {copy.currentBill} · {currentBillDays}d
                    </p>
                    <p className="font-display text-2xl font-bold text-[#0A0A0A]">
                      {formatInr(currentBillInr)}
                    </p>
                  </div>
                </div>

                {/* Dotted Receipt Line Items */}
                <div className="space-y-2 border-y-2 border-dashed border-[#0A0A0A]/25 py-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-[#404040]">
                      <Calendar className="h-3.5 w-3.5 text-[#0A0A0A]" />
                      {copy.extraDaysTag}
                    </span>
                    <span className="font-bold text-[#0A0A0A]">
                      +{formatInr(billingPeriodImpactInr)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-[#404040]">
                      <TrendingUp className="h-3.5 w-3.5 text-[#FF4D4D]" />
                      {copy.dailySpikeTag} ({formatSignedPct(dailyKwhPctChange)})
                    </span>
                    <span className="font-bold text-[#FF4D4D]">
                      +{formatInr(usageIncreaseImpactInr)}
                    </span>
                  </div>
                </div>

                {/* Split Bar */}
                <div className="flex h-7 w-full overflow-hidden rounded-full border-2 border-[#0A0A0A] bg-[#F4F1EA]">
                  <div
                    style={{ width: "50%" }}
                    className="flex items-center justify-center bg-[#FACC15] text-[10px] font-bold text-[#0A0A0A]"
                  >
                    50% ({formatInr(billingPeriodImpactInr)})
                  </div>
                  <div
                    style={{ width: "50%" }}
                    className="flex items-center justify-center border-l-2 border-[#0A0A0A] bg-[#FF4D4D] text-[10px] font-bold text-[#0A0A0A]"
                  >
                    50% ({formatInr(usageIncreaseImpactInr)})
                  </div>
                </div>

                {/* Paper Barcode / Receipt Footer */}
                <div className="flex items-center justify-between pt-1 text-[10px] text-[#404040]">
                  <span>STATUS: CHECK DAILY SPIKE</span>
                  <span className="tracking-[0.25em] font-bold text-[#0A0A0A]">
                    ||||| || |||| |||
                  </span>
                </div>
              </div>

              {/* Serrated Paper Receipt Bottom Edge */}
              <div
                className="h-3 w-full border-b-[3px] border-[#0A0A0A]"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 10px 12px, #F4F1EA 7px, #FFFDF7 8px)",
                  backgroundSize: "20px 14px",
                }}
              />
            </div>
          </div>
        </section>

        {/* Clean 3-Step Overview */}
        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold uppercase tracking-tight">
            {copy.howItWorks}
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {steps.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.num} className="card-brutal flex flex-col gap-3 p-5">
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#0A0A0A] ${s.bg}`}
                    >
                      <Icon className="h-5 w-5 text-[#0A0A0A]" />
                    </span>
                    <span className="font-mono text-xs font-bold text-[#404040]">
                      STEP {s.num}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0A0A0A]">{s.title}</h3>
                  <p className="text-sm leading-relaxed text-[#404040]">{s.body}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

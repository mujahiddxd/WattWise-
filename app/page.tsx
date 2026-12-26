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
import { runHotelInvestigationEngine } from "@/lib/calculations";
import { formatInr, formatSignedPct } from "@/lib/calculations/format";

export const dynamic = "force-dynamic";

export default function LandingPage() {
  const { attribution } = runHotelInvestigationEngine();
  const current = attribution.currentBillInr;
  const previous = current - attribution.totalBillDifferenceInr;

  const steps = [
    {
      num: "1",
      title: "Add Your Bills",
      body: "Upload a CSV, scan a bill photo/PDF, or test our 6-month sample passbook.",
      icon: FileSpreadsheet,
      bg: "bg-[#FACC15]",
    },
    {
      num: "2",
      title: "Spot What Changed",
      body: "See if the jump came from extra billing days, higher daily use, or meter/demand issues.",
      icon: TrendingUp,
      bg: "bg-[#FF4D4D]",
    },
    {
      num: "3",
      title: "Get Plain-English Answers",
      body: "4 AI reviewers check your situation and suggest practical, low-cost fixes first.",
      icon: Sparkles,
      bg: "bg-[#22C55E]",
    },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      {/* Top Header */}
      <header className="border-b-[3px] border-[#0A0A0A] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 md:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#0A0A0A] bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A]">
              <Zap className="h-5 w-5 fill-[#0A0A0A] text-[#0A0A0A]" />
            </span>
            <span className="font-display text-xl font-bold uppercase tracking-tight">
              WATTWISE
            </span>
          </div>
          <span className="rounded-full border-2 border-[#0A0A0A] bg-[#F4F1EA] px-3 py-1 font-mono text-[11px] font-bold uppercase">
            Electricity Bill Anomaly Finder
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-16 px-4 py-12 md:px-6 md:py-16">
        {/* Hero */}
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#0A0A0A] bg-white px-3.5 py-1.5 font-mono text-xs font-bold uppercase shadow-[3px_3px_0px_#0A0A0A]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" />
              For Hotels, Restaurants, Offices &amp; Shops
            </div>

            <h1 className="font-display text-5xl font-bold uppercase leading-[1.02] tracking-tight md:text-6xl">
              Know why your electricity bill jumped.
            </h1>

            <p className="max-w-lg text-lg leading-relaxed text-[#404040]">
              Upload your monthly bills or try the 6-month sample. WattWise separates{" "}
              <strong className="text-[#0A0A0A]">extra billing days</strong> from{" "}
              <strong className="text-[#0A0A0A]">real usage spikes</strong>, checks meter math, and
              explains what to fix in plain English.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/dashboard?sample=1"
                className="btn-volt inline-flex items-center gap-2 px-6 py-3.5 text-sm"
              >
                Try 6-Month Bill Demo
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard?upload=1"
                className="btn-secondary inline-flex items-center gap-2 px-6 py-3.5 text-sm uppercase"
              >
                <Upload className="h-4 w-4" />
                Upload / Scan Bill
              </Link>
            </div>
          </div>

          {/* Crisp Rounded Neubrutalist Bill Anomaly Preview Card */}
          <div className="lg:col-span-6">
            <div className="card-brutal-hero overflow-hidden bg-white">
              <div className="flex items-center justify-between border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
                <span className="font-display text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
                  Sample Diagnosis Preview
                </span>
                <span className="rounded-full border-2 border-[#0A0A0A] bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                  6-Month Check
                </span>
              </div>

              <div className="space-y-5 p-5 md:p-6">
                {/* Before -> Red Breakpoint -> After */}
                <div className="grid grid-cols-1 items-center gap-3 rounded-2xl border-2 border-[#0A0A0A] bg-[#F4F1EA] p-4 sm:grid-cols-[1fr_auto_1fr]">
                  <div className="rounded-xl border-2 border-[#0A0A0A] bg-white p-3 shadow-[2px_2px_0px_#0A0A0A]">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                      Last Bill · {attribution.previousBillDays}d
                    </p>
                    <p className="font-display text-2xl font-bold text-[#0A0A0A]">
                      {formatInr(previous)}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-1">
                    <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#0A0A0A] bg-[#FF4D4D] px-3 py-1 font-mono text-xs font-bold text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A]">
                      <AlertCircle className="h-3.5 w-3.5" />+
                      {formatInr(attribution.totalBillDifferenceInr)}
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#FACC15]">
                      <ArrowRight className="h-3.5 w-3.5 text-[#0A0A0A]" />
                    </span>
                  </div>

                  <div className="rounded-xl border-2 border-[#0A0A0A] bg-white p-3 shadow-[2px_2px_0px_#0A0A0A] sm:text-right">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                      Current · {attribution.currentBillDays}d
                    </p>
                    <p className="font-display text-2xl font-bold text-[#0A0A0A]">
                      {formatInr(current)}
                    </p>
                  </div>
                </div>

                {/* Split Bar */}
                <div className="space-y-2">
                  <div className="flex h-8 w-full overflow-hidden rounded-full border-2 border-[#0A0A0A] bg-[#F4F1EA]">
                    <div
                      style={{ width: "50%" }}
                      className="flex items-center justify-center bg-[#FACC15] font-mono text-[11px] font-bold text-[#0A0A0A]"
                    >
                      50% Extra Days ({formatInr(attribution.billingPeriodImpactInr)})
                    </div>
                    <div
                      style={{ width: "50%" }}
                      className="flex items-center justify-center border-l-2 border-[#0A0A0A] bg-[#FF4D4D] font-mono text-[11px] font-bold text-[#0A0A0A]"
                    >
                      50% Daily Spike ({formatInr(attribution.usageIncreaseImpactInr)})
                    </div>
                  </div>
                </div>

                {/* 2 Simple Clue Pills */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-center gap-2.5 rounded-xl border-2 border-[#0A0A0A] bg-[#FFFDF7] p-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#FACC15]">
                      <Calendar className="h-4 w-4 text-[#0A0A0A]" />
                    </span>
                    <div className="text-xs">
                      <p className="font-bold text-[#0A0A0A]">+6 Extra Billing Days</p>
                      <p className="text-[#404040]">Normal — not energy waste</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl border-2 border-[#0A0A0A] bg-[#FEF2F2] p-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#FF4D4D]">
                      <TrendingUp className="h-4 w-4 text-[#0A0A0A]" />
                    </span>
                    <div className="text-xs">
                      <p className="font-bold text-[#0A0A0A]">
                        Daily Use {formatSignedPct(attribution.dailyKwhPctChange)}
                      </p>
                      <p className="text-[#404040]">Real spike to investigate</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Clean 3-Step Overview */}
        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold uppercase tracking-tight">
            How It Works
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

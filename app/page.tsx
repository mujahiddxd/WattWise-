import Link from "next/link";
import { Zap, ArrowRight, Upload, Building2, Lock, CheckCircle2, AlertTriangle } from "lucide-react";
import { runHotelInvestigationEngine } from "@/lib/calculations";
import { formatInr, formatSignedPct } from "@/lib/calculations/format";

export const dynamic = "force-dynamic";

export default function LandingPage() {
  const { dataset, attribution, anomalies, reconciliation } = runHotelInvestigationEngine();

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      {/* Top Bar */}
      <header className="border-b-[3px] border-[#0A0A0A] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 md:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center border-2 border-[#0A0A0A] bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A]">
              <Zap className="h-5 w-5 fill-[#0A0A0A] text-[#0A0A0A]" />
            </span>
            <span className="font-display text-xl font-bold uppercase tracking-tight">
              WATTWISE
            </span>
          </div>
          <span className="synthetic-stamp">SYNTHETIC DEMO DATA</span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-12 md:px-6">
        {/* Hero */}
        <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 border-2 border-[#0A0A0A] bg-white px-3 py-1 font-mono text-xs font-bold uppercase shadow-[3px_3px_0px_#0A0A0A]">
              HLT-CA-04 · Forensic Utility Ledger
            </div>
            <h1 className="font-display text-5xl font-bold uppercase leading-[1.02] tracking-tight md:text-6xl">
              WattWise
            </h1>
            <p className="font-display text-2xl font-bold tracking-tight text-[#0A0A0A]">
              Know where your electricity went.
            </p>
            <p className="max-w-xl text-base leading-relaxed text-[#404040]">
              Separate longer billing periods from genuine consumption increases. Inspect
              reconciled 6-month meter data, trace every rupee to a permanent{" "}
              <span className="font-mono font-bold text-[#0A0A0A]">[E#]</span> exhibit, and test
              conservation scenarios with transparent assumptions.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/dashboard"
                className="btn-volt inline-flex items-center gap-2 px-6 py-3.5 text-sm"
              >
                Try Interactive Demo
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard?upload=1"
                className="btn-secondary inline-flex items-center gap-2 px-6 py-3.5 text-sm uppercase"
              >
                <Upload className="h-4 w-4" />
                Upload Electricity Data
              </Link>
            </div>
          </div>

          {/* Hotel Dossier Preview (driven by live engine, zero hardcoded fake values) */}
          <div className="lg:col-span-5">
            <div className="card-brutal-hero overflow-hidden bg-white">
              <div className="flex items-center justify-between border-b-2 border-[#0A0A0A] bg-[#FF4D4D] px-4 py-2.5">
                <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
                  <AlertTriangle className="h-4 w-4" />
                  Primary Demo · Live Snapshot
                </span>
                <span className="border-2 border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[10px] font-bold">
                  {dataset.building.historicalMonths} MONTHS
                </span>
              </div>

              <div className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-bold uppercase tracking-tight">
                      {dataset.building.name}
                    </h2>
                    <p className="font-mono text-xs text-[#404040]">
                      {dataset.building.location.city}, {dataset.building.location.state} ·{" "}
                      {dataset.building.floors} floors · {dataset.building.totalRooms} rooms
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center border-2 border-[#0A0A0A] bg-[#FACC15]">
                    <Building2 className="h-5 w-5" />
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                      {attribution.currentBillLabel} Bill
                    </p>
                    <p className="mt-1 tabular-nums-mono text-2xl font-bold">
                      {formatInr(attribution.currentBillInr)}
                    </p>
                    <p className="font-mono text-[11px] font-bold text-[#FF4D4D]">
                      +{formatInr(attribution.totalBillDifferenceInr)} (
                      {formatSignedPct(attribution.totalBillPctChange)})
                    </p>
                  </div>
                  <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                      Normalized Daily
                    </p>
                    <p className="mt-1 tabular-nums-mono text-2xl font-bold">
                      {attribution.currentDailyKwh}
                    </p>
                    <p className="font-mono text-[11px] font-bold text-[#A855F7]">
                      kWh/day ({formatSignedPct(attribution.dailyKwhPctChange)})
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 border-t-2 border-[#0A0A0A] pt-3 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span>Extended billing period ({attribution.currentBillDays}d)</span>
                    <span className="font-bold">+{formatInr(attribution.billingPeriodImpactInr)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Higher daily usage</span>
                    <span className="font-bold text-[#FF4D4D]">
                      +{formatInr(attribution.usageIncreaseImpactInr)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 text-[#404040]">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" />
                      {reconciliation.allMonthsReconciled ? "All months reconciled" : "Check data"}
                    </span>
                    <span>{anomalies.length} flags detected</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Demo Environment Selector */}
        <section className="space-y-4">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#404040]">
            Select Investigation Scenario
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Link
              href="/dashboard"
              className="card-brutal group flex flex-col justify-between border-t-[6px] border-t-[#22C55E] p-5 transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#0A0A0A]"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex border-2 border-[#0A0A0A] bg-[#22C55E] px-2 py-0.5 font-mono text-[11px] font-bold uppercase">
                    Active · Stage 1
                  </span>
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </div>
                <h3 className="font-display text-xl font-bold uppercase tracking-tight">
                  {dataset.building.name}
                </h3>
                <p className="text-sm text-[#404040]">
                  {dataset.building.totalRooms} rooms, {dataset.appliances.length} tracked
                  appliances, 6 reconciled billing periods with seeded overnight & unoccupied AC
                  anomalies.
                </p>
              </div>
            </Link>

            <div className="flex flex-col justify-between border-2 border-dashed border-[#0A0A0A]/50 bg-[#F4F1EA] p-5 opacity-75">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 border-2 border-[#0A0A0A]/60 bg-white px-2 py-0.5 font-mono text-[11px] font-bold uppercase">
                    <Lock className="h-3 w-3" />
                    Locked · Stage 2
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold uppercase tracking-tight text-[#404040]">
                  Small Business Demo (Gaming Café)
                </h3>
                <p className="text-sm text-[#404040]">
                  Unlocks only after the Hotel demonstration passes its complete verification
                  checkpoint.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

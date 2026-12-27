import Link from "next/link";
import { Zap, Upload } from "lucide-react";
import MeterHero from "@/components/landing/MeterHero";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { runHotelInvestigationEngine } from "@/lib/calculations";
import { formatInr } from "@/lib/calculations/format";

export const dynamic = "force-dynamic";

export default function LandingPage() {
  const { dataset, attribution, anomalies } = runHotelInvestigationEngine();
  const { building, appliances } = dataset;
  const current = attribution.currentBillInr;
  const previous = current - attribution.totalBillDifferenceInr;
  const perFloor = Math.round(building.totalRooms / building.floors);

  const bars = [
    { label: "Previous bill", value: previous, from: 0, color: "#C9CDD2" },
    { label: "Longer billing period", value: attribution.billingPeriodImpactInr, from: previous, color: "#FACC15" },
    { label: "Higher daily usage", value: attribution.usageIncreaseImpactInr, from: previous + attribution.billingPeriodImpactInr, color: "#FF4D4D" },
    { label: "Current bill", value: current, from: 0, color: "#0A0A0A" },
  ];
  const stats = [
    [formatInr(current), `${attribution.currentBillLabel} bill`],
    [String(attribution.currentBillDays), "billing days"],
    [String(attribution.currentDailyKwh), "kWh per day"],
    [String(appliances.length), "appliances tracked"],
  ];
  const steps = [
    ["Check the days", "Compare usage per day, so a longer bill is not mistaken for waste."],
    ["Find unusual use", "Look through hourly records and room activity."],
    ["Answer a few questions", "Tell WattWise what changed this month."],
    ["Test a fix", "See projected savings before spending money."],
  ];
  const council = [
    ["Forensics", "What changed in days and usage?"],
    ["Efficiency", "Which appliances and charges matter?"],
    ["Skeptic", "What else could explain it?"],
    ["Chief Auditor", "What should you do first?"],
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <header className="border-b-[3px] border-[#0A0A0A] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 md:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center border-2 border-[#0A0A0A] bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A]">
              <Zap className="h-5 w-5 fill-[#0A0A0A] text-[#0A0A0A]" />
            </span>
            <span className="font-display text-xl font-bold uppercase tracking-tight">WATTWISE</span>
          </div>
          <div className="flex items-center gap-2">
            <LanguageToggle compact />
            <span className="synthetic-stamp">SYNTHETIC DEMO DATA</span>
          </div>
        </div>
      </header>

      <main>
        <div className="mx-auto grid min-h-[80vh] max-w-6xl grid-cols-1 items-center gap-10 px-4 py-10 md:px-6 lg:grid-cols-2">
        <section className="space-y-6">
          <h1 className="font-display text-5xl font-bold uppercase leading-[1.02] tracking-tight md:text-6xl">
            Know where your electricity went.
          </h1>
          <p className="max-w-lg text-lg leading-relaxed text-[#404040]">
            Assume a hotel entered its past 6 months of electricity bills —{" "}
            {dataset.building.name}&rsquo;s {attribution.currentBillLabel} bill rose by{" "}
            <strong>{formatInr(attribution.totalBillDifferenceInr)}</strong>. Open the meter to see why, then describe your building and ACs.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard?sample=1" className="btn-volt inline-flex items-center px-6 py-3.5 text-sm">
              Try 6-Month Hotel Bill Demo
            </Link>
            <Link href="/dashboard?upload=1" className="btn-secondary inline-flex items-center gap-2 px-6 py-3.5 text-sm uppercase">
              <Upload className="h-4 w-4" />
              Upload electricity data
            </Link>
          </div>
        </section>

        <MeterHero
          readingKwh={Math.round(attribution.currentDailyKwh * attribution.currentBillDays)}
          billDays={attribution.currentBillDays}
          periodCost={attribution.billingPeriodImpactInr}
          usageCost={attribution.usageIncreaseImpactInr}
        />
        </div>

        <dl className="grid grid-cols-2 border-y-[3px] border-[#0A0A0A] bg-[#FACC15] md:grid-cols-4">
          {stats.map(([value, label]) => (
            <div key={label} className="p-6 text-center">
              <dt className="text-sm font-bold">{label}</dt>
              <dd className="font-display text-4xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>

        <section className="mx-auto max-w-6xl space-y-6 px-4 py-20 md:px-6">
          <h2 className="font-display text-4xl font-bold">Where the extra money came from</h2>
          {bars.map((bar) => (
            <div key={bar.label} className="grid items-center gap-2 md:grid-cols-[14rem_1fr_7rem]">
              <span className="font-bold">{bar.label}</span>
              <div className="relative h-12 border-2 border-[#0A0A0A] bg-white">
                <div
                  className="absolute inset-y-0"
                  style={{ left: `${(bar.from / current) * 100}%`, width: `${(bar.value / current) * 100}%`, background: bar.color }}
                />
              </div>
              <span className="font-mono font-bold">{formatInr(bar.value)}</span>
            </div>
          ))}
        </section>

        <section className="border-y-[3px] border-[#0A0A0A] bg-white">
          <div className="mx-auto max-w-6xl space-y-8 px-4 py-20 md:px-6">
            <h2 className="font-display text-4xl font-bold">How the investigation works</h2>
            <ol className="grid gap-5 md:grid-cols-4">
              {steps.map(([title, body], i) => (
                <li key={title} className="border-t-[6px] border-[#0A0A0A] pt-4">
                  <span className="font-display text-5xl font-bold">{i + 1}</span>
                  <h3 className="mt-2 text-xl font-bold">{title}</h3>
                  <p className="mt-1 text-[#404040]">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-12 px-4 py-20 md:px-6 lg:grid-cols-2">
          <div className="space-y-4">
            <h2 className="font-display text-4xl font-bold">Inside {building.name}</h2>
            <p className="text-lg text-[#404040]">
              {building.floors} floors, {building.totalRooms} rooms and {anomalies.length} flags waiting to be checked.
            </p>
            <div className="space-y-2 border-[3px] border-[#0A0A0A] bg-white p-4 shadow-[8px_8px_0px_#0A0A0A]">
              {Array.from({ length: building.floors }, (_, f) => building.floors - f).map((floor) => (
                <div key={floor} className="flex gap-2">
                  {Array.from({ length: perFloor }, (_, r) => (
                    <span key={r} className="flex-1 border-2 border-[#0A0A0A] bg-[#F4F1EA] py-3 text-center font-mono text-xs">
                      {floor * 100 + r + 1}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <h2 className="font-display text-4xl font-bold">Four AI reviewers</h2>
            {council.map(([name, question]) => (
              <div key={name} className="border-2 border-[#0A0A0A] bg-white p-4 shadow-[4px_4px_0px_#0A0A0A]">
                <h3 className="text-lg font-bold">{name}</h3>
                <p className="text-[#404040]">{question}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-6 bg-[#0A0A0A] px-4 py-20 text-center">
          <h2 className="font-display text-4xl font-bold text-white">
            {formatInr(attribution.usageIncreaseImpactInr)} still needs an explanation.
          </h2>
          <Link href="/dashboard?sample=1" className="btn-volt inline-flex px-8 py-4">
            Investigate the hotel
          </Link>
        </section>
      </main>
    </div>
  );
}

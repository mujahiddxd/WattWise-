"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Leaf,
  ExternalLink,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  TrendingDown,
  TrendingUp,
  Minus,
} from "lucide-react";
import {
  BEE_BUILDINGS_URL,
  DEFAULT_CEA_EMISSION_FACTOR_KG_PER_KWH,
  computeNextBillVerification,
  estimateCarbonImpact,
} from "@/lib/calculations/climate";
import { CLIMATE_STRINGS } from "@/lib/i18n/climate-strings";
import { useInvestigationStore } from "@/store/investigationStore";
import { useSimulationStore } from "@/store/simulationStore";
import type { NormalizedBillRecord } from "@/types";

interface ClimateImpactPanelProps {
  bills: NormalizedBillRecord[];
  projectedMonthlyKwhReduction: number;
}

export function ClimateImpactPanel({
  bills,
  projectedMonthlyKwhReduction,
}: ClimateImpactPanelProps) {
  const language = useInvestigationStore((s) => s.language);
  const copy = CLIMATE_STRINGS[language];

  const emissionFactor = useSimulationStore((s) => s.emissionFactorKgPerKwh);
  const setEmissionFactor = useSimulationStore((s) => s.setEmissionFactorKgPerKwh);
  const beeSetpointPctPerDegree = useSimulationStore((s) => s.beeSetpointPctPerDegree);

  const [baselineId, setBaselineId] = useState<string>("");
  const [nextBillId, setNextBillId] = useState<string>("");

  useEffect(() => {
    if (bills.length >= 2) {
      if (!baselineId || !bills.some((b) => b.id === baselineId)) {
        setBaselineId(bills[bills.length - 2].id);
      }
      if (!nextBillId || !bills.some((b) => b.id === nextBillId)) {
        setNextBillId(bills[bills.length - 1].id);
      }
    }
  }, [bills, baselineId, nextBillId]);

  const monthlyCarbon = useMemo(
    () => estimateCarbonImpact(projectedMonthlyKwhReduction, emissionFactor),
    [projectedMonthlyKwhReduction, emissionFactor]
  );
  const annualCarbon = useMemo(
    () => estimateCarbonImpact(projectedMonthlyKwhReduction * 12, emissionFactor),
    [projectedMonthlyKwhReduction, emissionFactor]
  );

  const baselineBill = bills.find((b) => b.id === baselineId);
  const nextBill = bills.find((b) => b.id === nextBillId);
  const verification = useMemo(() => {
    if (!baselineBill || !nextBill || baselineBill.id === nextBill.id) return null;
    return computeNextBillVerification({
      baselineBill,
      verificationBill: nextBill,
      projectedMonthlyKwhReduction,
      emissionFactorKgPerKwh: emissionFactor,
    });
  }, [baselineBill, nextBill, projectedMonthlyKwhReduction, emissionFactor]);

  return (
    <section className="card-brutal-hero overflow-hidden bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#0A0A0A] bg-[#22C55E] px-5 py-3">
        <div className="flex items-center gap-2">
          <Leaf className="h-5 w-5 text-[#0A0A0A]" />
          <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
            {copy.sectionTitle}
          </h2>
        </div>
        <span className="border-2 border-[#0A0A0A] bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0A0A0A]">
          {copy.proxyBadge}
        </span>
      </div>

      <div className="space-y-5 p-5">
        {/* 1. Editable CEA CO₂ Factor & Avoided Proxy Grid */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3.5 md:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="cea-emission-factor"
                className="font-mono text-[11px] font-bold uppercase text-[#0A0A0A]"
              >
                {copy.factorLabel}
              </label>
              <button
                type="button"
                onClick={() => setEmissionFactor(DEFAULT_CEA_EMISSION_FACTOR_KG_PER_KWH)}
                className="inline-flex items-center gap-1 border border-[#0A0A0A] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold hover:bg-[#FACC15]"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                {copy.resetFactor}
              </button>
            </div>
            <input
              id="cea-emission-factor"
              type="number"
              min={0}
              max={2}
              step={0.005}
              value={emissionFactor}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v) && v >= 0 && v <= 2) {
                  setEmissionFactor(v);
                }
              }}
              className="mt-2 w-full border-2 border-[#0A0A0A] bg-white px-3 py-1.5 font-mono text-sm font-bold"
            />
            <p className="mt-1.5 font-mono text-[10px] text-[#404040]">{copy.sourceNote}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 md:col-span-7">
            <div className="flex flex-col justify-between border-2 border-[#0A0A0A] bg-[#F0FDF4] p-3.5">
              <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                {copy.monthlyAvoided}
              </p>
              <p className="mt-1 tabular-nums-mono text-2xl font-bold text-[#0A0A0A]">
                {monthlyCarbon.kgCo2.toLocaleString("en-IN")} kg
              </p>
              <p className="font-mono text-[10px] text-[#404040]">
                {monthlyCarbon.kwh.toLocaleString("en-IN")} kWh/mo × {emissionFactor}
              </p>
            </div>

            <div className="flex flex-col justify-between border-2 border-[#0A0A0A] bg-[#F0FDF4] p-3.5">
              <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                {copy.annualAvoided}
              </p>
              <p className="mt-1 tabular-nums-mono text-2xl font-bold text-[#0A0A0A]">
                {annualCarbon.tonnesCo2} tCO₂
              </p>
              <p className="font-mono text-[10px] text-[#404040]">
                {annualCarbon.kgCo2.toLocaleString("en-IN")} kg CO₂/yr
              </p>
            </div>
          </div>
        </div>

        <p className="border-2 border-[#0A0A0A] bg-[#FFF3C4] px-3 py-2 font-mono text-[11px] font-bold text-[#0A0A0A]">
          {copy.disclaimer}
        </p>

        {/* 2. Next-Bill Verification Loop (Baseline -> Action -> Next Bill -> Measured) */}
        <div className="space-y-3 border-2 border-[#0A0A0A] bg-[#F4F1EA] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-tight text-[#0A0A0A]">
              {copy.verifyTitle}
            </h3>
            <span className="border border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
              {copy.verifyBadge}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-bold uppercase">
            {copy.steps.map((label, idx) => (
              <span key={label} className="inline-flex items-center gap-1.5">
                <span
                  className={`border border-[#0A0A0A] px-2 py-0.5 ${
                    idx === 3 && verification?.status === "reduced"
                      ? "bg-[#22C55E]"
                      : idx <= 2 && bills.length >= 2
                        ? "bg-[#FACC15]"
                        : "bg-white"
                  }`}
                >
                  {label}
                </span>
                {idx < 3 && <ArrowRight className="h-3 w-3 text-[#404040]" />}
              </span>
            ))}
          </div>

          {bills.length < 2 ? (
            <p className="font-mono text-xs text-[#404040]">{copy.needTwoBills}</p>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                    {copy.baselineSelect}
                  </label>
                  <select
                    value={baselineId}
                    onChange={(e) => setBaselineId(e.target.value)}
                    className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
                  >
                    {bills.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.billLabel} ({b.dailyKwh} kWh/d · {b.billingDays}d)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                    {copy.nextBillSelect}
                  </label>
                  <select
                    value={nextBillId}
                    onChange={(e) => setNextBillId(e.target.value)}
                    className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
                  >
                    {bills.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.billLabel} ({b.dailyKwh} kWh/d · {b.billingDays}d)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {verification && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="border-2 border-[#0A0A0A] bg-white p-3">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                      {copy.projectedLabel}
                    </p>
                    <p className="mt-1 tabular-nums-mono text-lg font-bold text-[#3B82F6]">
                      -{verification.projectedMonthlyKwhReduction} kWh/mo
                    </p>
                    <p className="font-mono text-[10px] text-[#404040]">
                      (-{verification.projectedDailyKwhReduction} kWh/day est.)
                    </p>
                  </div>

                  <div
                    className={`border-2 border-[#0A0A0A] p-3 sm:col-span-2 ${
                      verification.status === "reduced"
                        ? "bg-[#22C55E]/20"
                        : verification.status === "increased"
                          ? "bg-[#FF4D4D]/15"
                          : "bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                        {copy.measuredLabel}
                      </p>
                      <span className="inline-flex items-center gap-1 border border-[#0A0A0A] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold">
                        {verification.status === "reduced" ? (
                          <TrendingDown className="h-3 w-3 text-[#22C55E]" />
                        ) : verification.status === "increased" ? (
                          <TrendingUp className="h-3 w-3 text-[#FF4D4D]" />
                        ) : (
                          <Minus className="h-3 w-3 text-[#404040]" />
                        )}
                        {verification.status === "reduced"
                          ? copy.statusReduced
                          : verification.status === "increased"
                            ? copy.statusIncreased
                            : copy.statusUnchanged}
                      </span>
                    </div>
                    <p className="mt-1 tabular-nums-mono text-lg font-bold text-[#0A0A0A]">
                      {verification.measuredDeltaDailyKwh > 0 ? "+" : ""}
                      {verification.measuredDeltaDailyKwh} kWh/day (
                      {verification.measuredDeltaPct > 0 ? "+" : ""}
                      {verification.measuredDeltaPct}%)
                    </p>
                    <p className="font-mono text-[10px] text-[#0A0A0A]">
                      {verification.baselineBillLabel}: {verification.baselineDailyKwh} →{" "}
                      {verification.verificationBillLabel}: {verification.measuredDailyKwh} kWh/day ·{" "}
                      {copy.monthlyEqLabel}{" "}
                      <strong>
                        {verification.measuredMonthlyEquivalentKwhReduction > 0 ? "-" : "+"}
                        {Math.abs(verification.measuredMonthlyEquivalentKwhReduction)} kWh
                      </strong>
                      {verification.avoidedKgCo2Per30d > 0 && (
                        <>
                          {" "}
                          · {copy.co2ProxyLabel}{" "}
                          <strong>~{verification.avoidedKgCo2Per30d} kg CO₂</strong>
                        </>
                      )}
                    </p>
                  </div>
                </div>
              )}

              <p className="font-mono text-[10px] text-[#404040]">{copy.caveat}</p>
            </div>
          )}
        </div>

        {/* 3. Clickable BEE Research Anchor Card */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-[#0A0A0A] bg-[#EFF6FF] p-3.5">
          <div className="flex items-start gap-2.5 max-w-2xl">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" />
            <div>
              <p className="font-display text-xs font-bold uppercase text-[#0A0A0A]">
                {copy.beeTitle}
              </p>
              <p className="mt-0.5 font-mono text-[11px] leading-relaxed text-[#404040]">
                {copy.beeBody(beeSetpointPctPerDegree)}
              </p>
            </div>
          </div>
          <a
            href={BEE_BUILDINGS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary inline-flex shrink-0 items-center gap-1.5 bg-white px-3 py-2 text-[11px] uppercase hover:bg-[#FACC15]"
          >
            {copy.beeLinkLabel}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}

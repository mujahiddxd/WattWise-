"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Leaf,
  ExternalLink,
  CheckCircle2,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Minus,
  Check,
  Car,
  Trees,
  Zap,
  Sun,
  Droplets,
  Clock,
  ShieldCheck,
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

  const emissionFactor = DEFAULT_CEA_EMISSION_FACTOR_KG_PER_KWH;
  const beeSetpointPctPerDegree = useSimulationStore((s) => s.beeSetpointPctPerDegree);

  const [baselineId, setBaselineId] = useState<string>("");
  const [nextBillId, setNextBillId] = useState<string>("");

  const boardRef = useRef<HTMLDivElement | null>(null);
  const leftCardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const rightCardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [wireCoords, setWireCoords] = useState<{
    y1: number;
    y2: number;
    height: number;
  } | null>(null);

  const updateWireCoords = useCallback(() => {
    const board = boardRef.current;
    const leftEl = baselineId ? leftCardRefs.current[baselineId] : null;
    const rightEl = nextBillId ? rightCardRefs.current[nextBillId] : null;
    if (!board || !leftEl || !rightEl) {
      setWireCoords(null);
      return;
    }
    const boardRect = board.getBoundingClientRect();
    const leftRect = leftEl.getBoundingClientRect();
    const rightRect = rightEl.getBoundingClientRect();
    const clampY = (y: number) => Math.max(12, Math.min(boardRect.height - 12, y));
    setWireCoords({
      y1: clampY(leftRect.top - boardRect.top + leftRect.height / 2),
      y2: clampY(rightRect.top - boardRect.top + rightRect.height / 2),
      height: Math.max(boardRect.height, 120),
    });
  }, [baselineId, nextBillId]);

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

  // ~0.15 kg CO2/km average passenger car; ~21 kg CO2/yr per mature tree
  const monthlyCarKm = Math.round(monthlyCarbon.kgCo2 / 0.15);
  const annualTrees = Math.round(annualCarbon.kgCo2 / 21);
  const hasSavingsPlan = projectedMonthlyKwhReduction > 0;

  // Real-math example shown when no savings action is toggled yet
  const exampleMonthlyKwh = 100;
  const exampleMonthlyCarbon = useMemo(
    () => estimateCarbonImpact(exampleMonthlyKwh, emissionFactor),
    [emissionFactor]
  );
  const exampleAnnualCarbon = useMemo(
    () => estimateCarbonImpact(exampleMonthlyKwh * 12, emissionFactor),
    [emissionFactor]
  );
  const exampleTrees = Math.max(1, Math.round(exampleAnnualCarbon.kgCo2 / 21));
  const exampleCarKm = Math.round(exampleMonthlyCarbon.kgCo2 / 0.15);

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

  useLayoutEffect(() => {
    updateWireCoords();
  }, [updateWireCoords, bills.length, verification]);

  useEffect(() => {
    window.addEventListener("resize", updateWireCoords);
    return () => window.removeEventListener("resize", updateWireCoords);
  }, [updateWireCoords]);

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
        {/* 1. Impact-First CO₂ Cards (or Visual Example when 0 actions selected) */}
        <div>
          {hasSavingsPlan ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col justify-between border-2 border-[#0A0A0A] bg-[#F0FDF4] p-4">
                  <p className="font-mono text-[11px] font-bold uppercase text-[#262626]">
                    {copy.monthlyAvoided}
                  </p>
                  <p className="mt-1 tabular-nums-mono text-3xl font-bold text-[#0A0A0A]">
                    {monthlyCarbon.kgCo2.toLocaleString("en-IN")} kg
                  </p>
                  <div className="mt-2 space-y-1 font-mono text-[11px] text-[#262626]">
                    <p>
                      {monthlyCarbon.kwh.toLocaleString("en-IN")} kWh/mo × {emissionFactor}
                    </p>
                    <p className="inline-flex items-center gap-1.5 font-bold text-[#14532D]">
                      <Car className="h-3.5 w-3.5 shrink-0" />
                      {copy.carKmEquiv(monthlyCarKm)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col justify-between border-2 border-[#0A0A0A] bg-[#F0FDF4] p-4">
                  <p className="font-mono text-[11px] font-bold uppercase text-[#262626]">
                    {copy.annualAvoided}
                  </p>
                  <p className="mt-1 tabular-nums-mono text-3xl font-bold text-[#0A0A0A]">
                    {annualCarbon.tonnesCo2}{" "}
                    <span className="text-lg font-bold">
                      {language === "hi" ? "टन CO₂" : "tonnes CO₂"}
                    </span>
                  </p>
                  <div className="mt-2 space-y-1.5 font-mono text-[11px] text-[#262626]">
                    <p>{annualCarbon.kgCo2.toLocaleString("en-IN")} {language === "hi" ? "kg CO₂/वर्ष" : "kg CO₂/yr"}</p>
                    <div className="flex flex-wrap items-center gap-1.5 font-bold text-[#14532D]">
                      <span className="inline-flex items-center gap-0.5">
                        {Array.from({ length: Math.min(6, Math.max(1, annualTrees)) }).map((_, i) => (
                          <Trees key={i} className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                        ))}
                      </span>
                      <span>{copy.treesEquiv(annualTrees)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col justify-between border-2 border-dashed border-[#0A0A0A] bg-[#F0FDF4] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-xs font-bold uppercase tracking-tight text-[#0A0A0A]">
                    {copy.zeroStateTitle}
                  </p>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Trees key={i} className="h-4 w-4 text-[#15803D]" />
                    ))}
                    <span className="ml-1 font-mono text-[11px] font-bold text-[#14532D]">
                      ≈ {exampleTrees} {language === "hi" ? "पेड़/वर्ष" : "trees/yr"}
                    </span>
                  </div>
                </div>
                <p className="mt-2 font-mono text-xs font-medium leading-relaxed text-[#0A0A0A]">
                  {copy.zeroStateBody(
                    exampleMonthlyKwh,
                    exampleMonthlyCarbon.kgCo2,
                    exampleTrees,
                    exampleCarKm
                  )}
                </p>
              </div>
            )}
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
            {copy.steps.map((label, idx) => {
              const isDone = (idx <= 2 && bills.length >= 2) || (idx === 3 && Boolean(verification));
              const isCurrentMeasured = idx === 3 && Boolean(verification);
              return (
                <span key={label} className="inline-flex items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 border border-[#0A0A0A] px-2 py-0.5 ${
                      isCurrentMeasured
                        ? verification?.status === "reduced"
                          ? "bg-[#22C55E]"
                          : verification?.status === "increased"
                            ? "bg-[#FF4D4D]/25"
                            : "bg-[#FACC15]"
                        : isDone
                          ? "bg-[#FACC15]"
                          : "bg-white"
                    }`}
                  >
                    {isDone && <Check className="h-2.5 w-2.5 shrink-0" />}
                    {label}
                  </span>
                  {idx < 3 && <ArrowRight className="h-3 w-3 text-[#404040]" />}
                </span>
              );
            })}
          </div>

          {bills.length < 2 ? (
            <p className="font-mono text-xs font-medium text-[#262626]">{copy.needTwoBills}</p>
          ) : (
            <div className="space-y-3">
              <p className="font-mono text-[11px] font-bold text-[#262626]">
                {copy.clickToConnectHint}
              </p>

              {/* Match-the-Column Interactive Month Comparison with Live SVG Wire */}
              <div
                ref={boardRef}
                className="relative grid grid-cols-1 gap-3 md:grid-cols-[1fr_190px_1fr] md:items-stretch md:gap-0"
              >
                {/* Left Column: Baseline Month */}
                <div className="z-10 space-y-2">
                  <p className="font-mono text-[11px] font-bold uppercase text-[#0A0A0A]">
                    {copy.baselineSelect}
                  </p>
                  <div className="space-y-1.5">
                    {bills.map((b) => {
                      const isSelected = b.id === baselineId;
                      return (
                        <button
                          key={b.id}
                          ref={(el) => {
                            leftCardRefs.current[b.id] = el;
                          }}
                          type="button"
                          onClick={() => {
                            setBaselineId(b.id);
                            if (b.id === nextBillId) {
                              const alt = bills.find((x) => x.id !== b.id);
                              if (alt) setNextBillId(alt.id);
                            }
                          }}
                          className={`relative flex w-full items-center justify-between gap-2 border-2 border-[#0A0A0A] px-3 py-2 text-left transition-colors ${
                            isSelected
                              ? "bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A]"
                              : "bg-white hover:bg-[#FFFDF7]"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs font-bold text-[#0A0A0A]">
                              {b.billLabel}
                            </p>
                            <p className="font-mono text-[11px] font-medium text-[#262626]">
                              {b.dailyKwh} kWh/d · {b.billingDays}d
                            </p>
                          </div>
                          <span
                            className={`h-3 w-3 shrink-0 rounded-full border-2 border-[#0A0A0A] ${
                              isSelected ? "bg-[#0A0A0A]" : "bg-white"
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Center Column (Desktop): Dynamic SVG Wire + Energy Delta Pill */}
                <div className="relative hidden md:flex md:items-center md:justify-center">
                  {wireCoords && verification && (
                    <svg
                      className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden"
                      viewBox={`0 0 190 ${wireCoords.height}`}
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        d={`M 0 ${wireCoords.y1} C 85 ${wireCoords.y1}, 105 ${wireCoords.y2}, 190 ${wireCoords.y2}`}
                        fill="none"
                        stroke={
                          verification.status === "reduced"
                            ? "#16A34A"
                            : verification.status === "increased"
                              ? "#DC2626"
                              : "#404040"
                        }
                        strokeWidth={3.5}
                        strokeLinecap="round"
                      />
                    </svg>
                  )}

                  {verification && (
                    <div
                      className={`z-10 mx-2 border-2 border-[#0A0A0A] px-2.5 py-2 text-center shadow-[2px_2px_0px_#0A0A0A] ${
                        verification.status === "reduced"
                          ? "bg-[#DCFCE7]"
                          : verification.status === "increased"
                            ? "bg-[#FEE2E2]"
                            : "bg-white"
                      }`}
                    >
                      <div className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[#0A0A0A]">
                        <Zap className="h-3 w-3 shrink-0" />
                        <span>
                          {verification.status === "reduced"
                            ? copy.lessUsedLabel
                            : verification.status === "increased"
                              ? copy.moreUsedLabel
                              : copy.sameUsedLabel}
                        </span>
                      </div>
                      <p
                        className={`mt-0.5 tabular-nums-mono text-xs font-bold ${
                          verification.status === "reduced"
                            ? "text-[#14532D]"
                            : verification.status === "increased"
                              ? "text-[#991B1B]"
                              : "text-[#0A0A0A]"
                        }`}
                      >
                        {verification.measuredDeltaDailyKwh > 0 ? "+" : ""}
                        {verification.measuredDeltaDailyKwh} kWh/d
                      </p>
                      <p className="font-mono text-[10px] font-bold text-[#0A0A0A]">
                        ({verification.measuredDeltaPct > 0 ? "+" : ""}
                        {verification.measuredDeltaPct}%)
                      </p>
                    </div>
                  )}
                </div>

                {/* Mobile Connector */}
                {verification && (
                  <div className="flex items-center justify-center md:hidden">
                    <div
                      className={`w-full border-2 border-[#0A0A0A] px-3 py-2 text-center ${
                        verification.status === "reduced"
                          ? "bg-[#DCFCE7]"
                          : verification.status === "increased"
                            ? "bg-[#FEE2E2]"
                            : "bg-white"
                      }`}
                    >
                      <p className="font-mono text-xs font-bold text-[#0A0A0A]">
                        {verification.status === "reduced"
                          ? copy.lessUsedLabel
                          : verification.status === "increased"
                            ? copy.moreUsedLabel
                            : copy.sameUsedLabel}
                        : {verification.measuredDeltaDailyKwh > 0 ? "+" : ""}
                        {verification.measuredDeltaDailyKwh} kWh/day (
                        {verification.measuredDeltaPct > 0 ? "+" : ""}
                        {verification.measuredDeltaPct}%)
                      </p>
                    </div>
                  </div>
                )}

                {/* Right Column: Comparison / Next Bill */}
                <div className="z-10 space-y-2">
                  <p className="font-mono text-[11px] font-bold uppercase text-[#0A0A0A]">
                    {copy.nextBillSelect}
                  </p>
                  <div className="space-y-1.5">
                    {bills.map((b) => {
                      const isSelected = b.id === nextBillId;
                      const isSameAsBaseline = b.id === baselineId;
                      const selectedBg =
                        verification?.status === "reduced"
                          ? "bg-[#DCFCE7]"
                          : verification?.status === "increased"
                            ? "bg-[#FEE2E2]"
                            : "bg-[#FACC15]";
                      return (
                        <button
                          key={b.id}
                          ref={(el) => {
                            rightCardRefs.current[b.id] = el;
                          }}
                          type="button"
                          disabled={isSameAsBaseline}
                          onClick={() => setNextBillId(b.id)}
                          className={`relative flex w-full items-center justify-between gap-2 border-2 border-[#0A0A0A] px-3 py-2 text-left transition-colors ${
                            isSameAsBaseline
                              ? "cursor-not-allowed bg-[#E5E5E5] opacity-50"
                              : isSelected
                                ? `${selectedBg} shadow-[2px_2px_0px_#0A0A0A]`
                                : "bg-white hover:bg-[#FFFDF7]"
                          }`}
                        >
                          <span
                            className={`h-3 w-3 shrink-0 rounded-full border-2 border-[#0A0A0A] ${
                              isSelected ? "bg-[#0A0A0A]" : "bg-white"
                            }`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-mono text-xs font-bold text-[#0A0A0A]">
                              {b.billLabel}
                            </p>
                            <p className="font-mono text-[11px] font-medium text-[#262626]">
                              {b.dailyKwh} kWh/d · {b.billingDays}d
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {verification && verification.baselineDays !== verification.verificationDays && (
                <p className="font-mono text-[11px] font-medium text-[#262626]">
                  {copy.billingDaysDiffHint(
                    verification.baselineBillLabel,
                    verification.baselineDays,
                    verification.verificationBillLabel,
                    verification.verificationDays
                  )}
                </p>
              )}

              {verification && (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="border-2 border-[#0A0A0A] bg-white p-3">
                      <p className="font-mono text-[11px] font-bold uppercase text-[#262626]">
                        {copy.projectedLabel}
                      </p>
                      <p className="mt-1 tabular-nums-mono text-lg font-bold text-[#1D4ED8]">
                        {hasSavingsPlan
                          ? `-${verification.projectedDailyKwhReduction} kWh/day`
                          : "No plan selected"}
                      </p>
                      <p className="font-mono text-[11px] text-[#262626]">
                        {copy.monthlyEqLabel}{" "}
                        <strong>
                          {hasSavingsPlan
                            ? `-${verification.projectedMonthlyKwhReduction} kWh`
                            : "0 kWh"}
                        </strong>
                      </p>
                    </div>

                    <div
                      className={`border-2 border-[#0A0A0A] p-3 sm:col-span-2 ${
                        verification.status === "reduced"
                          ? "bg-[#DCFCE7]"
                          : verification.status === "increased"
                            ? "bg-[#FEE2E2]"
                            : "bg-white"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-mono text-[11px] font-bold uppercase text-[#0A0A0A]">
                          {copy.measuredLabel}
                        </p>
                        <span className="inline-flex items-center gap-1 border border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#0A0A0A]">
                          {verification.status === "reduced" ? (
                            <TrendingDown className="h-3 w-3 text-[#15803D]" />
                          ) : verification.status === "increased" ? (
                            <TrendingUp className="h-3 w-3 text-[#B91C1C]" />
                          ) : (
                            <Minus className="h-3 w-3 text-[#262626]" />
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
                      <p className="font-mono text-[11px] font-medium text-[#0A0A0A]">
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

                  <p
                    className={`border-2 border-[#0A0A0A] px-3 py-2 font-mono text-xs font-bold text-[#0A0A0A] ${
                      !hasSavingsPlan
                        ? "bg-[#FFF3C4]"
                        : verification.status === "reduced"
                          ? "bg-[#DCFCE7]"
                          : verification.status === "increased"
                            ? "bg-[#FEE2E2]"
                            : "bg-white"
                    }`}
                  >
                    {!hasSavingsPlan
                      ? copy.noPlanTargetVerdict
                      : verification.status === "reduced"
                        ? Math.abs(verification.measuredDeltaDailyKwh) >=
                          verification.projectedDailyKwhReduction
                          ? copy.verdictReducedMet(
                              Math.abs(verification.measuredDeltaDailyKwh),
                              verification.projectedDailyKwhReduction
                            )
                          : copy.verdictReducedPartial(
                              Math.abs(verification.measuredDeltaDailyKwh),
                              verification.projectedDailyKwhReduction
                            )
                        : verification.status === "increased"
                          ? copy.verdictIncreased(
                              verification.measuredDeltaDailyKwh,
                              verification.projectedDailyKwhReduction
                            )
                          : copy.verdictUnchanged(verification.projectedDailyKwhReduction)}
                  </p>
                </>
              )}

              <p className="font-mono text-[11px] font-medium text-[#262626]">{copy.caveat}</p>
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

        {/* 4. Glowing Solar Panel Tips & Official Govt. Portals Card */}
        <div className="relative overflow-hidden rounded-2xl border-[3px] border-[#0A0A0A] bg-gradient-to-br from-[#FEF9C3] via-[#FFFBEB] to-[#FFEDD5] p-4 shadow-[0_0_24px_rgba(250,204,21,0.55),5px_5px_0px_#0A0A0A]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[#0A0A0A]/20">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#0A0A0A] bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A]">
                <span className="absolute -inset-1 -z-0 animate-pulse rounded-xl bg-[#FACC15]/50" />
                <Sun className="relative z-10 h-5 w-5 text-[#0A0A0A]" />
              </span>
              <div>
                <h3 className="font-display text-sm font-bold uppercase tracking-tight text-[#0A0A0A]">
                  {language === "hi"
                    ? "सोलर पैनल उपयोगकर्ता? त्वरित टिप्स और सरकारी पोर्टल"
                    : "Using Solar Panels? Quick Tips & Official Govt. Links"}
                </h3>
                <p className="font-mono text-[10px] font-bold text-[#92400E]">
                  {language === "hi"
                    ? "अधिक उत्पादन और कम ग्रिड बिल के लिए — सभी लिंक आधिकारिक .gov.in पोर्टल हैं"
                    : "Boost generation & trim grid bills — verified official .gov.in portals"}
                </p>
              </div>
            </div>
            <span className="rounded-full border-2 border-[#0A0A0A] bg-[#FACC15] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A]">
              {language === "hi" ? "✦ सोलर टिप" : "✦ Solar Tips"}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[
              {
                Icon: Droplets,
                title: language === "hi" ? "पैनल साफ़ रखें (हर 2–4 सप्ताह)" : "Clean Panels (Every 2–4 Weeks)",
                body:
                  language === "hi"
                    ? "धूल और पक्षियों की बीट से सोलर उत्पादन काफी घट सकता है — सुबह सादे पानी से धीरे-धीरे साफ़ करें।"
                    : "Dust & bird droppings can cut output — rinse gently in the cool morning for better yield.",
              },
              {
                Icon: Clock,
                title: language === "hi" ? "भारी लोड दिन में चलाएं (10–15 बजे)" : "Shift Heavy Loads (10 AM–3 PM)",
                body:
                  language === "hi"
                    ? "पानी की मोटर, लॉन्ड्री और गीज़र दोपहर की धूप में चलाएं ताकि सीधी सोलर बिजली उपयोग हो।"
                    : "Run pumps, laundry & heaters during peak sunshine to maximize direct self-consumption.",
              },
              {
                Icon: Sun,
                title: language === "hi" ? "छाया और झुकाव (Tilt) जांचें" : "Check Shading & Panel Tilt",
                body:
                  language === "hi"
                    ? "एक छोटे हिस्से पर पेड़/टंकी की छाया भी पूरे स्ट्रिंग का उत्पादन घटा सकती है।"
                    : "Even partial shade from tanks or trees lowers string output; keep midday sky clear.",
              },
              {
                Icon: ShieldCheck,
                title: language === "hi" ? "नेट मीटर और इन्वर्टर जांच" : "Verify Net Meter & Inverter",
                body:
                  language === "hi"
                    ? "अपने बिजली बिल पर एक्सपोर्ट (kWh) क्रेडिट और इन्वर्टर ऐप में दैनिक उत्पादन का मिलान करें।"
                    : "Match exported kWh credits on your DISCOM bill against your inverter generation log.",
              },
            ].map(({ Icon, title, body }) => (
              <div
                key={title}
                className="flex items-start gap-2.5 rounded-xl border-2 border-[#0A0A0A] bg-white/95 p-3 shadow-[2px_2px_0px_#0A0A0A]"
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#0A0A0A] bg-[#FEF08A]">
                  <Icon className="h-4 w-4 text-[#0A0A0A]" />
                </span>
                <div>
                  <p className="font-display text-xs font-bold text-[#0A0A0A]">{title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#404040]">{body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-[#0A0A0A]/25 pt-3">
            <div className="flex flex-wrap gap-2">
              <a
                href="https://pmsuryaghar.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0A0A0A] bg-[#FACC15] px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A] hover:bg-[#FDE047]"
              >
                {language === "hi" ? "पीएम सूर्य घर पोर्टल" : "PM Surya Ghar Portal"}
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://mnre.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0A0A0A] bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A] hover:bg-[#F4F1EA]"
              >
                {language === "hi" ? "MNRE (ऊर्जा मंत्रालय)" : "MNRE (Govt. of India)"}
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://vedas.sac.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0A0A0A] bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A] hover:bg-[#F4F1EA]"
              >
                {language === "hi" ? "ISRO सोलर कैलकुलेटर" : "ISRO Solar Calculator"}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="font-mono text-[10px] text-[#78350F]">
              {language === "hi"
                ? "नोट: पीएम सूर्य घर सब्सिडी आवासीय कनेक्शनों के लिए है; व्यावसायिक भवनों के लिए अपने DISCOM के नेट-मीटरिंग नियम जांचें।"
                : "Note: PM Surya Ghar subsidies apply to residential connections; commercial buildings should check DISCOM net-metering rules."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

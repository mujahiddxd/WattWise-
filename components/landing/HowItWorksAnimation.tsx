"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  FileText,
  ScanLine,
  Building2,
  Sparkles,
  Activity,
  FileCheck2,
  Play,
  Pause,
  RotateCcw,
} from "lucide-react";
import { FlyingBill } from "./workflow/FlyingBill";
import { OCRScanner } from "./workflow/OCRScanner";
import { ExtractedDataParticles } from "./workflow/ExtractedDataParticles";
import { AIAgentCouncil } from "./workflow/AIAgentCouncil";
import { EnergyTwin } from "./workflow/EnergyTwin";
import { SavingsReveal } from "./workflow/SavingsReveal";
import { ImpactDashboardStage } from "./workflow/ImpactDashboardStage";
import { FinalImpactReportStage } from "./workflow/FinalImpactReportStage";
import type { ConservationAction } from "@/types";

interface HowItWorksAnimationProps {
  heading: string;
  step1Title: string;
  step1Body: string;
  step2Title: string;
  step2Body: string;
  step3Title: string;
  step3Body: string;
  recommendedActions?: ConservationAction[];
  currentBillInr?: number;
  totalBillDifferenceInr?: number;
}

const TOTAL_DURATION = 24; // 6 sequential stages across 24 seconds
const STAGE_W = 1100;
const STAGE_H = 580;

const NAV_STEPS = [
  { num: "01", label: "BILL INGEST", startTime: 0, icon: FileText, color: "#FFD719" },
  { num: "02", label: "OCR SCAN", startTime: 2, icon: ScanLine, color: "#FF4545" },
  { num: "03", label: "AI + 3D TWIN", startTime: 5, icon: Building2, color: "#3985F5" },
  { num: "04", label: "SAVINGS", startTime: 12, icon: Sparkles, color: "#20C878" },
  { num: "05", label: "IMPACT DASHBOARD", startTime: 16, icon: Activity, color: "#3985F5" },
  { num: "06", label: "FINAL REPORT", startTime: 20, icon: FileCheck2, color: "#20C878" },
];

function getActiveStep(time: number): number {
  if (time < 2) return 0;
  if (time < 5) return 1;
  if (time < 12) return 2;
  if (time < 16) return 3;
  if (time < 20) return 4;
  return 5;
}

export function HowItWorksAnimation({
  heading,
  recommendedActions = [],
  currentBillInr = 42000,
  totalBillDifferenceInr = 12000,
}: HowItWorksAnimationProps) {
  const [time, setTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [runKey, setRunKey] = useState<number>(0);
  const [stageScale, setStageScale] = useState<number>(1);
  const [manualSelectedIds, setManualSelectedIds] = useState<string[] | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  const topActions = useMemo(
    () => recommendedActions.slice(0, 3),
    [recommendedActions]
  );

  // Auto-apply actions sequentially during Stage 04 (12s-16s) unless user manually toggles
  const activeSelectedIds = useMemo(() => {
    if (manualSelectedIds !== null) return manualSelectedIds;
    if (time < 12.2) return [];
    const autoIds: string[] = [];
    if (topActions[0] && time >= 12.3) autoIds.push(topActions[0].id);
    if (topActions[1] && time >= 13.1) autoIds.push(topActions[1].id);
    if (topActions[2] && time >= 13.9) autoIds.push(topActions[2].id);
    return autoIds;
  }, [manualSelectedIds, time, topActions]);

  const handleToggleAction = (id: string) => {
    setManualSelectedIds((prev) => {
      const base = prev ?? activeSelectedIds;
      return base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
    });
  };

  const selectedActions = useMemo(
    () => topActions.filter((a) => activeSelectedIds.includes(a.id)),
    [topActions, activeSelectedIds]
  );

  const monthlySavingsInr = useMemo(
    () => selectedActions.reduce((sum, a) => sum + a.projectedMonthlySavingsInr, 0),
    [selectedActions]
  );
  const annualSavingsInr = monthlySavingsInr * 12;
  const investmentCostInr = useMemo(
    () => selectedActions.reduce((sum, a) => sum + a.investmentInr, 0),
    [selectedActions]
  );
  const monthlyKwhSavings = useMemo(
    () => selectedActions.reduce((sum, a) => sum + a.estimatedMonthlyKwhReduction, 0),
    [selectedActions]
  );

  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const padX = 24;
      const padY = 16;
      const availW = Math.max(rect.width - padX, 200);
      const availH = Math.max(rect.height - padY, 200);
      const nextScale = Math.min(availW / STAGE_W, availH / STAGE_H, 1.15);
      setStageScale(nextScale);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    let last = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTime((prev) => {
        const next = prev + dt;
        if (next >= TOTAL_DURATION) {
          setRunKey((k) => k + 1);
          setManualSelectedIds(null);
          return 0;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying]);

  const activeStep = getActiveStep(time);

  const handleSelectStep = (startTime: number) => {
    setTime(startTime);
    setRunKey((k) => k + 1);
  };

  const handleReplay = () => {
    setManualSelectedIds(null);
    setTime(0);
    setRunKey((k) => k + 1);
    setIsPlaying(true);
  };

  const progressPct = Math.min((time / TOTAL_DURATION) * 100, 100);

  return (
    <section
      id="how-it-works"
      className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10"
    >
      {/* Minimal Header + Controls */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="rounded-md border-2 border-[#111111] bg-[#FFD719] px-2.5 py-1 font-mono text-xs font-black tracking-wider text-[#111111] shadow-[2px_2px_0px_#111111]">
            LIVE DEMO
          </span>
          <h2 className="font-mono text-2xl font-black tracking-tight text-[#111111] sm:text-3xl lg:text-4xl">
            {heading}
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? "Pause animation" : "Play animation"}
            className="flex items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-[#F4F1E8] px-3.5 py-2 font-mono text-xs font-black text-[#111111] shadow-[3px_3px_0px_#111111] transition-transform active:translate-x-[1px] active:translate-y-[1px]"
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4" />
                <span>PAUSE</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                <span>PLAY</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay animation"
            className="flex items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-[#FFD719] px-3.5 py-2 font-mono text-xs font-black text-[#111111] shadow-[3px_3px_0px_#111111] transition-transform active:translate-x-[1px] active:translate-y-[1px]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>REPLAY</span>
          </button>
        </div>
      </div>

      {/* 6-Step Synchronized Navigation */}
      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {NAV_STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isActive = activeStep === idx;
          return (
            <button
              key={step.num}
              type="button"
              onClick={() => handleSelectStep(step.startTime)}
              className={`flex items-center gap-2.5 rounded-xl border-[3px] border-[#111111] px-3 py-2.5 text-left transition-all ${
                isActive
                  ? "bg-[#111111] text-[#F4F1E8] shadow-[4px_4px_0px_#FFD719]"
                  : "bg-[#F4F1E8] text-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-white"
              }`}
            >
              <div
                style={{ backgroundColor: step.color }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border-2 border-[#111111]"
              >
                <Icon className="h-4 w-4 text-[#111111]" />
              </div>
              <div className="min-w-0">
                <div className="font-mono text-[10px] font-bold opacity-70">
                  {step.num}
                </div>
                <div className="truncate font-mono text-[11px] font-black sm:text-xs">
                  {step.label}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Cinematic Animation Workspace: 3-row flex column so status bar & progress bar never overlap animations */}
      <div
        className="flex h-[clamp(340px,62vh,720px)] w-full flex-col overflow-hidden rounded-2xl border-[3px] border-[#111111] bg-[#F4F1E8] shadow-[10px_10px_0px_#111111]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(17,17,17,0.14) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
        {/* Dedicated Top Status Bar */}
        <div className="flex shrink-0 items-center justify-between px-4 pt-3.5 sm:px-6 sm:pt-4">
          <div className="flex items-center gap-2 rounded-lg border-2 border-[#111111] bg-white px-3 py-1 font-mono text-[11px] font-black text-[#111111] shadow-[2px_2px_0px_#111111]">
            <span
              className="h-2.5 w-2.5 rounded-full border border-[#111111]"
              style={{ backgroundColor: NAV_STEPS[activeStep].color }}
            />
            <span>{NAV_STEPS[activeStep].label}</span>
            <span className="text-[#111111]/55">
              {time.toFixed(1)}s / {TOTAL_DURATION}s
            </span>
          </div>
        </div>

        {/* Centered Proportionally-Scaled Animation Stage */}
        <div
          ref={stageContainerRef}
          className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 sm:p-5"
        >
          <div
            key={runKey}
            style={{
              width: STAGE_W,
              height: STAGE_H,
              transform: `scale(${stageScale})`,
              transformOrigin: "center center",
            }}
            className="relative flex shrink-0 items-center justify-center"
          >
            {/* Camera-like subtle stage zoom wrapper */}
            <motion.div
              animate={{
                scale: activeStep === 1 ? 1.02 : activeStep === 3 ? 1.02 : 1,
              }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="relative flex h-full w-full items-center justify-center"
            >
              {/* Scene 1, 2 & 3A: Flying Bill */}
              <FlyingBill time={time} />

              {/* Scene 2: Red Laser OCR Scanner */}
              <OCRScanner active={time >= 2 && time < 5} />

              {/* Scene 2: Extracted 3D Data Particles */}
              <ExtractedDataParticles active={time >= 2.2 && time < 5} />

              {/* Scene 3A: Four AI Agents */}
              <AIAgentCouncil
                active={time >= 5 && time < 9}
                converge={time >= 9 && time < 10}
                time={time}
              />

              {/* Scene 3B & 4: 3D Energy Twin */}
              <EnergyTwin
                active={time >= 9 && time < 12.6}
                optimized={time >= 11.2}
              />

              {/* Scene 4: Merged Savings + Savings Wallet */}
              <SavingsReveal
                active={time >= 12 && time < 16}
                actions={topActions}
                selectedIds={activeSelectedIds}
                onToggleAction={handleToggleAction}
                monthlySavingsInr={monthlySavingsInr}
                annualSavingsInr={annualSavingsInr}
                investmentCostInr={investmentCostInr}
              />

              {/* Scene 5: Impact Dashboard */}
              <ImpactDashboardStage
                active={time >= 16 && time < 20}
                monthlyKwhSavings={monthlyKwhSavings}
                monthlySavingsInr={monthlySavingsInr}
                annualSavingsInr={annualSavingsInr}
              />

              {/* Scene 6: Final Report */}
              <FinalImpactReportStage
                active={time >= 20}
                currentBillInr={currentBillInr}
                totalBillDifferenceInr={totalBillDifferenceInr}
                monthlySavingsInr={monthlySavingsInr}
                annualSavingsInr={annualSavingsInr}
                monthlyKwhSavings={monthlyKwhSavings}
              />
            </motion.div>
          </div>
        </div>

        {/* Dedicated Bottom Timeline Progress Bar */}
        <div className="h-2.5 w-full shrink-0 border-t-2 border-[#111111] bg-white">
          <div
            className="h-full bg-[#FFD719] transition-all duration-75"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </section>
  );
}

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
import { useInvestigationStore } from "@/store/investigationStore";
import type { SupportedLanguage } from "@/lib/i18n/translations";
import type { ConservationAction } from "@/types";

interface HowItWorksAnimationProps {
  heading: string;
  recommendedActions?: ConservationAction[];
  currentBillInr?: number;
  totalBillDifferenceInr?: number;
}

const TOTAL_DURATION = 24; // 6 sequential stages across 24 seconds
const STAGE_W = 1100;
const STAGE_H = 580;

const STAGE_LABELS: Record<
  SupportedLanguage,
  [string, string, string, string, string, string]
> = {
  en: ["BILL INGEST", "OCR SCAN", "AI + 3D TWIN", "SAVINGS", "IMPACT DASHBOARD", "FINAL REPORT"],
  hi: ["बिल अपलोड", "OCR स्कैन", "AI + 3D ट्विन", "बचत योजना", "प्रभाव डैशबोर्ड", "अंतिम रिपोर्ट"],
  mr: ["बिल अपलोड", "OCR स्कॅन", "AI + 3D ट्विन", "बचत योजना", "प्रभाव डॅशबोर्ड", "अंतिम अहवाल"],
  ta: ["பில் பதிவேற்றம்", "OCR ஸ்கேன்", "AI + 3D மாதிரி", "சேமிப்பு", "தாக்கப் பலகை", "இறுதி அறிக்கை"],
};

const CONTROL_COPY: Record<
  SupportedLanguage,
  { liveDemo: string; start: string; pause: string; replay: string }
> = {
  en: { liveDemo: "LIVE DEMO", start: "START", pause: "PAUSE", replay: "REPLAY" },
  hi: { liveDemo: "लाइव डेमो", start: "शुरू करें", pause: "रोकें", replay: "दोबारा" },
  mr: { liveDemo: "थेट डेमो", start: "सुरू करा", pause: "थांबवा", replay: "पुन्हा" },
  ta: { liveDemo: "நேரடி டெமோ", start: "தொடங்கு", pause: "இடைநிறுத்து", replay: "மீண்டும்" },
};

const NAV_STEPS = [
  { num: "01", startTime: 0, icon: FileText, color: "#FFD719" },
  { num: "02", startTime: 2, icon: ScanLine, color: "#FF4545" },
  { num: "03", startTime: 5, icon: Building2, color: "#3985F5" },
  { num: "04", startTime: 12, icon: Sparkles, color: "#20C878" },
  { num: "05", startTime: 16, icon: Activity, color: "#3985F5" },
  { num: "06", startTime: 20, icon: FileCheck2, color: "#20C878" },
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
  const lang = useInvestigationStore((s) => s.language);
  const stageLabels = STAGE_LABELS[lang];
  const controls = CONTROL_COPY[lang];
  const [time, setTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [runKey, setRunKey] = useState<number>(0);
  const [stageScale, setStageScale] = useState<number>(1);
  const [manualSelectedIds, setManualSelectedIds] = useState<string[] | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  const topActions = useMemo(
    () => recommendedActions.slice(0, 3),
    [recommendedActions]
  );

  const activeSelectedIds = useMemo(() => {
    if (manualSelectedIds !== null) return manualSelectedIds;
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
    setIsPlaying(true);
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
            {controls.liveDemo}
          </span>
          <h2 className="font-mono text-2xl font-black tracking-tight text-[#111111] sm:text-3xl lg:text-4xl">
            {heading}
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? "Pause animation" : "Start animation"}
            className={`flex items-center gap-1.5 rounded-lg border-2 border-[#111111] px-4 py-2 font-mono text-xs font-black text-[#111111] shadow-[3px_3px_0px_#111111] transition-transform active:translate-x-[1px] active:translate-y-[1px] ${
              isPlaying ? "bg-[#F4F1E8]" : "bg-[#22C55E]"
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4" />
                <span>{controls.pause}</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                <span>{controls.start}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay animation"
            className="flex items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-white px-3 py-2 font-mono text-xs font-black text-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-[#F4F1E8]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{controls.replay}</span>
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
                  {stageLabels[idx]}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Cinematic Animation Workspace */}
      <div
        className="flex h-[clamp(340px,62vh,720px)] w-full flex-col overflow-hidden rounded-2xl border-[3px] border-[#111111] bg-[#F4F1E8] shadow-[10px_10px_0px_#111111]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(17,17,17,0.14) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
        <div className="flex shrink-0 items-center justify-between px-4 pt-3.5 sm:px-6 sm:pt-4">
          <div className="flex items-center gap-2 rounded-lg border-2 border-[#111111] bg-white px-3 py-1 font-mono text-[11px] font-black text-[#111111] shadow-[2px_2px_0px_#111111]">
            <span
              className="h-2.5 w-2.5 rounded-full border border-[#111111]"
              style={{ backgroundColor: NAV_STEPS[activeStep].color }}
            />
            <span>{stageLabels[activeStep]}</span>
            <span className="text-[#111111]/55">
              {time.toFixed(1)}s / {TOTAL_DURATION}s
            </span>
          </div>
        </div>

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
            <motion.div
              animate={{
                scale: activeStep === 1 ? 1.02 : activeStep === 3 ? 1.02 : 1,
              }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="relative flex h-full w-full items-center justify-center"
            >
              <FlyingBill time={time} />
              <OCRScanner active={time >= 2 && time < 5} />
              <ExtractedDataParticles active={time >= 2.2 && time < 5} />
              <AIAgentCouncil
                active={time >= 5 && time < 9}
                converge={time >= 9 && time < 10}
                time={time}
              />
              <EnergyTwin
                active={time >= 9 && time < 12.6}
                optimized={time >= 11.2}
              />
              <SavingsReveal
                active={time >= 12 && time < 16}
                actions={topActions}
                selectedIds={activeSelectedIds}
                onToggleAction={handleToggleAction}
                monthlySavingsInr={monthlySavingsInr}
                annualSavingsInr={annualSavingsInr}
                investmentCostInr={investmentCostInr}
              />
              <ImpactDashboardStage
                active={time >= 16 && time < 20}
                monthlyKwhSavings={monthlyKwhSavings}
                monthlySavingsInr={monthlySavingsInr}
                annualSavingsInr={annualSavingsInr}
              />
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

"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Play, Pause, RotateCcw } from "lucide-react";
import { useInvestigationStore } from "@/store/investigationStore";
import type { SupportedLanguage } from "@/lib/i18n/translations";
import type { AgentExecutionStatus, AgentId } from "@/types";
import {
  AGENTS,
  CONNECTORS,
  PipelineStage,
  type InvestigationAnimPhase,
} from "./pipeline/PipelineStage";

interface CouncilWorkflowAnimationProps {
  statuses: Record<AgentId, AgentExecutionStatus>;
  onVerifiedComplete?: () => void;
}

const TOTAL_DURATION = 6.5; // 5s pipeline + 1.5s VERIFIED success display
const STAGE_W = 1240;
const STAGE_H = 300;

const AGENT_LABELS: Record<
  SupportedLanguage,
  { forensics: string; efficiency: string; skeptic: string; auditor: string }
> = {
  en: {
    forensics: "1. Forensics",
    efficiency: "2. Efficiency",
    skeptic: "3. Skeptic",
    auditor: "4. Chief Auditor",
  },
  hi: {
    forensics: "1. फ़ॉरेंसिक",
    efficiency: "2. दक्षता",
    skeptic: "3. समीक्षक",
    auditor: "4. मुख्य ऑडिटर",
  },
  mr: {
    forensics: "1. फॉरेन्सिक",
    efficiency: "2. कार्यक्षमता",
    skeptic: "3. समीक्षक",
    auditor: "4. मुख्य ऑडिटर",
  },
  ta: {
    forensics: "1. பில் ஆய்வு",
    efficiency: "2. திறன் ஆய்வு",
    skeptic: "3. சரிபார்ப்பாளர்",
    auditor: "4. தலைமை தணிக்கையாளர்",
  },
};

const COPY_BY_LANG: Record<
  SupportedLanguage,
  {
    title: string;
    liveBadge: (pct: number, p: InvestigationAnimPhase) => string;
    bill: string;
    signals: string;
    processing: string;
    completing: string;
    verified: string;
  }
> = {
  en: {
    title: "4 AI Reviewers Collaborating",
    liveBadge: (pct, p) =>
      `${pct}% · ${p === "verified" ? "ALL EVIDENCE VERIFIED" : "PROCESSING"}`,
    bill: "Electricity bill activating...",
    signals: "Distributing signals to all 4 AI agents...",
    processing: "All 4 AI agents analyzing bill evidence simultaneously...",
    completing: "All 4 AI agents verified · finalizing...",
    verified: "ALL EVIDENCE VERIFIED",
  },
  hi: {
    title: "4 AI विशेषज्ञ मिलकर जांच कर रहे हैं",
    liveBadge: (pct, p) =>
      `${pct}% · ${p === "verified" ? "सभी प्रमाण सत्यापित" : "प्रक्रिया जारी"}`,
    bill: "बिजली बिल सक्रिय हो रहा है...",
    signals: "सभी 4 AI एजेंटों को संकेत भेजे जा रहे हैं...",
    processing: "सभी 4 AI एजेंट एक साथ बिल का विश्लेषण कर रहे हैं...",
    completing: "सभी 4 AI एजेंट पूर्ण · अंतिम सत्यापन...",
    verified: "सभी प्रमाण सत्यापित",
  },
  mr: {
    title: "4 AI तज्ञ एकत्र तपासणी करत आहेत",
    liveBadge: (pct, p) =>
      `${pct}% · ${p === "verified" ? "सर्व पुरावे प्रमाणित" : "प्रक्रिया सुरू"}`,
    bill: "वीज बिल सक्रिय होत आहे...",
    signals: "सर्व 4 AI एजंटना सिग्नल पाठवले जात आहेत...",
    processing: "सर्व 4 AI एजंट एकाच वेळी विश्लेषण करत आहेत...",
    completing: "सर्व 4 AI एजंट पूर्ण · अंतिम प्रमाणन...",
    verified: "सर्व पुरावे प्रमाणित",
  },
  ta: {
    title: "4 AI நிபுணர்கள் இணைந்து ஆய்வு செய்கிறார்கள்",
    liveBadge: (pct, p) =>
      `${pct}% · ${p === "verified" ? "அனைத்து ஆதாரங்களும் உறுதி" : "செயலாக்கம்"}`,
    bill: "மின் பில் செயல்படுத்தப்படுகிறது...",
    signals: "4 AI முகவர்களுக்கும் சிக்னல்கள் அனுப்பப்படுகின்றன...",
    processing: "4 AI முகவர்களும் ஒரே நேரத்தில் ஆய்வு செய்கிறார்கள்...",
    completing: "4 AI முகவர்களும் முடிந்தது · இறுதி சரிபார்ப்பு...",
    verified: "அனைத்து ஆதாரங்களும் உறுதி",
  },
};

function getPhaseAtTime(t: number): InvestigationAnimPhase {
  if (t >= 5.0) return "verified";
  if (t >= 4.0) return "completing";
  if (t >= 1.5) return "processing";
  if (t >= 0.5) return "signals";
  return "bill";
}

export function CouncilWorkflowAnimation({
  statuses,
  onVerifiedComplete,
}: CouncilWorkflowAnimationProps) {
  const lang = useInvestigationStore((s) => s.language);
  const [phase, setPhase] = useState<InvestigationAnimPhase>("bill");
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [animComplete, setAnimComplete] = useState<boolean>(false);
  const [stageScale, setStageScale] = useState<number>(1);

  const rootRef = useRef<HTMLElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const timeTextRef = useRef<HTMLSpanElement | null>(null);
  const badgeTextRef = useRef<HTMLSpanElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const phaseRef = useRef<InvestigationAnimPhase>("bill");
  const langRef = useRef<SupportedLanguage>(lang);
  const hasContinuedRef = useRef<boolean>(false);

  langRef.current = lang;

  const anyFailed =
    statuses.forensics === "failed" ||
    statuses.efficiency === "failed" ||
    statuses.skeptic === "failed" ||
    statuses.auditor === "failed";

  const allAgentsCompleted =
    statuses.forensics === "completed" &&
    statuses.efficiency === "completed" &&
    statuses.skeptic === "completed" &&
    statuses.auditor === "completed";

  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const availW = Math.max(rect.width - 16, 200);
      const availH = Math.max(rect.height - 16, 200);
      setStageScale(Math.min(availW / STAGE_W, availH / STAGE_H, 1.1));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Single coordinated 6-second GSAP timeline (no automatic restart, no auto-navigation)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const ctx = gsap.context(() => {
      const qs = <T extends Element>(sel: string) => root.querySelector<T>(sel);

      const billCard = qs<HTMLElement>("[data-bill-card]");
      const verifiedCard = qs<HTMLElement>("[data-verified-card]");
      const verifiedIcon = qs<SVGElement>("[data-verified-icon]");

      const tl = gsap.timeline({
        paused: false,
        onComplete: () => {
          setAnimComplete(true);
        },
        onUpdate: () => {
          const t = tl.time();
          const pct = Math.min(Math.round((t / 5.0) * 100), 100);
          const nextPhase = getPhaseAtTime(t);

          if (progressBarRef.current) {
            progressBarRef.current.style.width = `${pct}%`;
          }
          if (timeTextRef.current) {
            timeTextRef.current.textContent = `${t.toFixed(1)}s / ${TOTAL_DURATION}s`;
          }
          if (badgeTextRef.current) {
            badgeTextRef.current.textContent = COPY_BY_LANG[
              langRef.current
            ].liveBadge(pct, nextPhase);
          }

          if (nextPhase !== phaseRef.current) {
            phaseRef.current = nextPhase;
            setPhase(nextPhase);
          }
        },
      });

      // --- INITIAL STATE (t = 0) ---
      if (billCard) {
        tl.set(billCard, {
          x: -18,
          scale: 0.95,
          opacity: 0,
          boxShadow: "5px 5px 0px #111111",
        });
      }

      if (verifiedCard) {
        tl.set(verifiedCard, {
          scale: 0.95,
          opacity: 0.75,
          backgroundColor: "#F4F1E8",
          boxShadow: "5px 5px 0px #111111",
        });
      }

      CONNECTORS.forEach((connId) => {
        const packet = qs<HTMLElement>(`[data-connector-packet="${connId}"]`);
        if (packet) {
          tl.set(packet, { x: 0, opacity: 0 });
        }
      });

      AGENTS.forEach((agent) => {
        const card = qs<HTMLElement>(`[data-agent-card="${agent.id}"]`);
        const icon = qs<HTMLElement>(`[data-agent-icon="${agent.id}"]`);
        const bar = qs<HTMLElement>(`[data-agent-progress="${agent.id}"]`);
        const check = qs<HTMLElement>(`[data-agent-check="${agent.id}"]`);

        if (card) {
          tl.set(card, {
            scale: 1,
            backgroundColor: "#F4F1E8",
            boxShadow: "5px 5px 0px #111111",
          });
        }
        if (icon) tl.set(icon, { scale: 1 });
        if (bar) tl.set(bar, { width: "0%", backgroundColor: agent.color });
        if (check) tl.set(check, { scale: 0, opacity: 0 });
      });

      // =========================================================
      // 0–0.5s: ELECTRICITY BILL ACTIVATES
      // =========================================================
      if (billCard) {
        tl.to(
          billCard,
          {
            x: 0,
            scale: 1,
            opacity: 1,
            boxShadow: "5px 5px 0px #111111, 0 0 10px rgba(255,215,25,0.45)",
            duration: 0.5,
            ease: "power2.out",
          },
          0
        );
      }

      // =========================================================
      // 0.5–1.5s: FOUR AI AGENTS RECEIVE SIGNALS SIMULTANEOUSLY
      // =========================================================
      CONNECTORS.slice(0, 4).forEach((connId) => {
        const packet = qs<HTMLElement>(`[data-connector-packet="${connId}"]`);
        if (!packet) return;

        tl.set(packet, { x: 0, opacity: 0 }, 0.5)
          .to(packet, { opacity: 1, duration: 0.15, ease: "power1.out" }, 0.5)
          .to(packet, { x: 30, duration: 0.85, ease: "power2.inOut" }, 0.55)
          .to(packet, { opacity: 0, duration: 0.15, ease: "power1.in" }, 1.35);
      });

      // =========================================================
      // 1.5–4.0s: ALL FOUR AGENTS PROCESS SIMULTANEOUSLY
      // =========================================================
      AGENTS.forEach((agent) => {
        const card = qs<HTMLElement>(`[data-agent-card="${agent.id}"]`);
        const icon = qs<HTMLElement>(`[data-agent-icon="${agent.id}"]`);
        const bar = qs<HTMLElement>(`[data-agent-progress="${agent.id}"]`);

        if (card) {
          tl.to(
            card,
            {
              scale: 1.02,
              backgroundColor: "#FFFFFF",
              duration: 0.35,
              ease: "power2.out",
            },
            1.5
          );
        }

        if (bar) {
          tl.to(
            bar,
            {
              width: "100%",
              duration: 2.5,
              ease: "power1.inOut",
            },
            1.5
          );
        }

        if (icon) {
          tl.to(
            icon,
            {
              scale: 1.1,
              duration: 0.45,
              repeat: 4,
              yoyo: true,
              ease: "sine.inOut",
            },
            1.5
          ).to(icon, { scale: 1, duration: 0.25, ease: "power2.out" }, 3.85);
        }
      });

      // Yellow data packets continue travelling along connectors 1–4 during processing
      CONNECTORS.slice(0, 4).forEach((connId) => {
        const packet = qs<HTMLElement>(`[data-connector-packet="${connId}"]`);
        if (!packet) return;

        tl.set(packet, { x: 0, opacity: 0 }, 1.8)
          .to(packet, { opacity: 1, duration: 0.15, ease: "power1.out" }, 1.8)
          .to(packet, { x: 30, duration: 1.2, ease: "sine.inOut" }, 1.9)
          .to(packet, { opacity: 0, duration: 0.15, ease: "power1.in" }, 3.1);
      });

      // =========================================================
      // 4.0–5.0s: ALL FOUR AGENTS COMPLETE & DISPLAY GREEN CHECKMARKS
      // =========================================================
      AGENTS.forEach((agent) => {
        const card = qs<HTMLElement>(`[data-agent-card="${agent.id}"]`);
        const bar = qs<HTMLElement>(`[data-agent-progress="${agent.id}"]`);
        const check = qs<HTMLElement>(`[data-agent-check="${agent.id}"]`);

        if (card) {
          tl.to(
            card,
            {
              scale: 1,
              backgroundColor: "#ECFDF5",
              duration: 0.4,
              ease: "power2.out",
            },
            4.0
          );
        }

        if (bar) {
          tl.to(
            bar,
            {
              backgroundColor: "#22C55E",
              duration: 0.35,
              ease: "power2.out",
            },
            4.0
          );
        }

        if (check) {
          tl.to(
            check,
            {
              scale: 1,
              opacity: 1,
              duration: 0.45,
              ease: "back.out(1.7)",
            },
            4.1
          );
        }
      });

      // =========================================================
      // 5.0–6.0s: FINAL VERIFIED ANIMATION
      // =========================================================
      const finalPacket = qs<HTMLElement>('[data-connector-packet="auditor-verified"]');
      if (finalPacket) {
        tl.set(finalPacket, { x: 0, opacity: 0 }, 4.9)
          .to(finalPacket, { opacity: 1, duration: 0.15, ease: "power1.out" }, 4.9)
          .to(finalPacket, { x: 30, duration: 0.55, ease: "power2.inOut" }, 5.0)
          .to(finalPacket, { opacity: 0, duration: 0.15, ease: "power1.in" }, 5.55);
      }

      if (verifiedCard) {
        tl.to(
          verifiedCard,
          {
            scale: 1.03,
            opacity: 1,
            backgroundColor: "#22C55E",
            boxShadow: "5px 5px 0px #111111, 0 0 12px rgba(34,197,94,0.4)",
            duration: 0.6,
            ease: "power2.out",
          },
          5.3
        );
      }

      if (verifiedIcon) {
        tl.to(verifiedIcon, { color: "#22C55E", duration: 0.4, ease: "power2.out" }, 5.3);
      }

      // Hold final VERIFIED state for 1.5 seconds (5.0s -> 6.5s) before auto-navigation
      tl.to({}, { duration: 1.5 }, 5.0);

      tlRef.current = tl;
    }, root);

    return () => {
      ctx.revert();
      tlRef.current = null;
    };
  }, []);

  // Sync Play / Pause with GSAP timeline without recreating it
  useEffect(() => {
    const tl = tlRef.current;
    if (!tl) return;
    if (!isPlaying || anyFailed) {
      tl.pause();
    } else if (tl.progress() < 1) {
      tl.play();
    }
  }, [isPlaying, anyFailed]);

  // Automatically navigate once after VERIFIED is displayed for 1.5s and all 4 agents complete
  useEffect(() => {
    if (!animComplete || !allAgentsCompleted || hasContinuedRef.current) return;
    if (!onVerifiedComplete) return;
    hasContinuedRef.current = true;
    onVerifiedComplete();
  }, [animComplete, allAgentsCompleted, onVerifiedComplete]);

  const handleReplay = () => {
    hasContinuedRef.current = false;
    phaseRef.current = "bill";
    setAnimComplete(false);
    setPhase("bill");
    setIsPlaying(true);
    tlRef.current?.restart();
  };

  const c = COPY_BY_LANG[lang];
  const headline = c[phase];

  return (
    <section
      ref={rootRef}
      className="card-brutal-hero overflow-hidden bg-[#F4F1E8]"
      aria-live="polite"
      aria-label={c.title}
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#111111] bg-[#FFD719] px-5 py-3">
        <div className="flex items-center gap-2.5">
          <span className="h-3 w-3 shrink-0 rounded-full border border-[#111111] bg-[#22C55E] animate-pulse" />
          <h2 className="font-display text-sm font-black uppercase tracking-tight text-[#111111]">
            {c.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? "Pause Animation" : "Resume Animation"}
            className="inline-flex items-center gap-1 rounded-full border-2 border-[#111111] bg-[#F4F1E8] px-3 py-0.5 font-mono text-[10px] font-black uppercase text-[#111111]"
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>
              {lang === "hi"
                ? isPlaying
                  ? "एनीमेशन रोकें"
                  : "एनीमेशन चलाएं"
                : isPlaying
                  ? "Pause Animation"
                  : "Resume Animation"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay Investigation"
            className="inline-flex items-center gap-1 rounded-full border-2 border-[#111111] bg-white px-3 py-0.5 font-mono text-[10px] font-black uppercase text-[#111111]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{lang === "hi" ? "दोबारा चलाएं" : "Replay Investigation"}</span>
          </button>

          <span
            ref={badgeTextRef}
            className="rounded-full border-2 border-[#111111] bg-white px-2.5 py-0.5 font-mono text-[10px] font-black uppercase text-[#111111]"
          >
            {c.liveBadge(0, phase)}
          </span>
        </div>
      </div>

      {/* Live Progress Bar */}
      <div className="h-2.5 w-full border-b-2 border-[#111111] bg-white">
        <div
          ref={progressBarRef}
          className="h-full bg-[#22C55E]"
          style={{ width: "0%" }}
        />
      </div>

      {/* Single Horizontal Pipeline Workspace */}
      <div
        className="flex h-[clamp(260px,42vh,400px)] w-full flex-col bg-[#F4F1E8]"
        style={{
          backgroundImage: "radial-gradient(rgba(17,17,17,0.12) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-3">
          <p className="font-mono text-xs font-black text-[#111111]">{headline}</p>
          <div className="flex items-center gap-3">
            <span
              ref={timeTextRef}
              className="font-mono text-[11px] font-bold text-[#111111]/60"
            >
              0.0s / {TOTAL_DURATION}s
            </span>
          </div>
        </div>

        <div
          ref={stageContainerRef}
          className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-2"
        >
          <div
            style={{
              width: STAGE_W,
              height: STAGE_H,
              transform: `scale(${stageScale})`,
              transformOrigin: "center center",
            }}
            className="relative flex shrink-0 items-center justify-center"
          >
            <PipelineStage phase={phase} labels={AGENT_LABELS[lang]} />
          </div>
        </div>
      </div>
    </section>
  );
}

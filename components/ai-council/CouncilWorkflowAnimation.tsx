"use client";

import { ArrowRight, Check, Search, Zap, Scale, ShieldCheck } from "lucide-react";
import type { AgentExecutionStatus, AgentId } from "@/types";

interface CouncilWorkflowAnimationProps {
  statuses: Record<AgentId, AgentExecutionStatus>;
}

const STAGE_META: Record<
  AgentId,
  {
    title: string;
    activeLabel: string;
    tags: string[];
    doneLabel: string;
    accentBg: string;
    icon: typeof Search;
  }
> = {
  forensics: {
    title: "1. Forensics",
    activeLabel: "Checking bills & extra days...",
    tags: ["Reading bills", "Checking spikes"],
    doneLabel: "Shared bill findings",
    accentBg: "bg-[#3B82F6] text-white",
    icon: Search,
  },
  efficiency: {
    title: "2. Efficiency",
    activeLabel: "Refining your building info...",
    tags: ["Checking rates", "Refining your info"],
    doneLabel: "Shared load & rate clues",
    accentBg: "bg-[#22C55E] text-[#0A0A0A]",
    icon: Zap,
  },
  skeptic: {
    title: "3. Skeptic",
    activeLabel: "Double-checking clues...",
    tags: ["Preventing double-counts", "Checking assumptions"],
    doneLabel: "Verified clues",
    accentBg: "bg-[#FB923C] text-[#0A0A0A]",
    icon: Scale,
  },
  auditor: {
    title: "4. Chief Auditor",
    activeLabel: "Fetching your best answer...",
    tags: ["Fetching good answer", "Simplifying summary"],
    doneLabel: "Ready",
    accentBg: "bg-[#A855F7] text-white",
    icon: ShieldCheck,
  },
};

function AgentNode({
  id,
  status,
}: {
  id: AgentId;
  status: AgentExecutionStatus;
}) {
  const meta = STAGE_META[id];
  const Icon = meta.icon;
  const isActive = status === "investigating";
  const isDone = status === "completed";

  return (
    <div
      className={`rounded-2xl border-2 border-[#0A0A0A] p-3.5 transition-all duration-300 ${
        isActive
          ? "bg-white shadow-[5px_5px_0px_#0A0A0A] ring-2 ring-[#FACC15]"
          : isDone
            ? "bg-[#F0FDF4] shadow-[3px_3px_0px_#0A0A0A]"
            : "bg-[#F4F1EA] opacity-70"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#0A0A0A] ${meta.accentBg}`}
          >
            <Icon className="h-4 w-4" />
          </span>
          <span className="font-display text-xs font-bold uppercase tracking-tight text-[#0A0A0A]">
            {meta.title}
          </span>
        </div>

        {isActive && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#0A0A0A] bg-[#FACC15] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0A0A0A]">
            <span className="h-2 w-2 rounded-full bg-[#0A0A0A] animate-ping" />
            Working
          </span>
        )}
        {isDone && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#0A0A0A] bg-[#22C55E] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0A0A0A]">
            <Check className="h-3 w-3" />
            Done
          </span>
        )}
      </div>

      <p className="mt-2.5 text-xs font-semibold text-[#0A0A0A]">
        {isActive
          ? meta.activeLabel
          : isDone
            ? meta.doneLabel
            : "Waiting for handoff..."}
      </p>

      {isActive && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {meta.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[#0A0A0A]/40 bg-[#F4F1EA] px-2 py-0.5 font-mono text-[10px] font-bold text-[#404040] animate-pulse"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function HandoffConnector({ active }: { active: boolean }) {
  return (
    <div className="flex items-center justify-center py-1 lg:px-1 lg:py-0">
      <div className="relative flex items-center gap-1.5">
        <svg
          width="44"
          height="12"
          viewBox="0 0 44 12"
          className="overflow-visible"
          aria-hidden="true"
        >
          <line
            x1="0"
            y1="6"
            x2="44"
            y2="6"
            stroke={active ? "#0A0A0A" : "rgba(10,10,10,0.25)"}
            strokeWidth="3"
            strokeDasharray="6 5"
            strokeLinecap="round"
            style={
              active
                ? { animation: "wattwise-dash 0.65s linear infinite" }
                : undefined
            }
          />
        </svg>
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0A0A0A] transition-all ${
            active
              ? "bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A] animate-bounce"
              : "bg-white opacity-60"
          }`}
        >
          <ArrowRight className="h-3.5 w-3.5 text-[#0A0A0A]" />
        </span>
      </div>
    </div>
  );
}

export function CouncilWorkflowAnimation({ statuses }: CouncilWorkflowAnimationProps) {
  const stage1Done =
    statuses.forensics === "completed" && statuses.efficiency === "completed";
  const stage2Done = statuses.skeptic === "completed";

  const headline =
    statuses.auditor === "investigating"
      ? "Chief Auditor is fetching your plain-English answer..."
      : statuses.skeptic === "investigating"
        ? "Skeptic is cross-checking Forensics & Efficiency clues..."
        : "Forensics & Efficiency are analyzing your bills and refining your info...";

  const progressPct =
    statuses.auditor === "investigating"
      ? 85
      : statuses.skeptic === "investigating"
        ? 55
        : 25;

  return (
    <section
      className="card-brutal-hero overflow-hidden bg-white"
      aria-live="polite"
      aria-label="AI Reviewers Collaborating"
    >
      <style>{`
        @keyframes wattwise-dash {
          from { stroke-dashoffset: 22; }
          to { stroke-dashoffset: 0; }
        }
      `}</style>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full border border-[#0A0A0A] bg-[#22C55E] animate-ping" />
          <h2 className="font-display text-sm font-bold uppercase tracking-tight text-[#0A0A0A]">
            4 AI Reviewers Collaborating
          </h2>
        </div>
        <span className="rounded-full border-2 border-[#0A0A0A] bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
          {progressPct}% · Passing Evidence Live
        </span>
      </div>

      {/* Live Progress Bar */}
      <div className="h-2 w-full border-b-2 border-[#0A0A0A] bg-[#F4F1EA]">
        <div
          className="h-full bg-[#22C55E] transition-all duration-500 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="space-y-4 p-5">
        <p className="font-mono text-xs font-bold text-[#404040]">{headline}</p>

        <div className="grid grid-cols-1 items-center gap-3 lg:grid-cols-[1.2fr_auto_1fr_auto_1fr]">
          {/* Stage 1: Forensics + Efficiency working in parallel */}
          <div className="space-y-3">
            <AgentNode id="forensics" status={statuses.forensics} />
            <AgentNode id="efficiency" status={statuses.efficiency} />
          </div>

          <HandoffConnector active={stage1Done || statuses.skeptic === "investigating"} />

          {/* Stage 2: Skeptic */}
          <AgentNode id="skeptic" status={statuses.skeptic} />

          <HandoffConnector active={stage2Done || statuses.auditor === "investigating"} />

          {/* Stage 3: Chief Auditor */}
          <AgentNode id="auditor" status={statuses.auditor} />
        </div>
      </div>
    </section>
  );
}

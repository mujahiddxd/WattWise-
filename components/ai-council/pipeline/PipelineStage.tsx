"use client";

import {
  Zap,
  Search,
  Scale,
  ShieldCheck,
  Check,
  CheckCircle2,
  FileText,
} from "lucide-react";

export type InvestigationAnimPhase =
  | "bill"
  | "signals"
  | "processing"
  | "completing"
  | "verified";

interface PipelineStageProps {
  phase: InvestigationAnimPhase;
  labels: {
    forensics: string;
    efficiency: string;
    skeptic: string;
    auditor: string;
  };
}

export const AGENTS = [
  {
    id: "forensics",
    color: "#3B82F6",
    textClass: "text-white",
    icon: Search,
  },
  {
    id: "efficiency",
    color: "#22C55E",
    textClass: "text-[#111111]",
    icon: Zap,
  },
  {
    id: "skeptic",
    color: "#FB923C",
    textClass: "text-[#111111]",
    icon: Scale,
  },
  {
    id: "auditor",
    color: "#A855F7",
    textClass: "text-white",
    icon: ShieldCheck,
  },
] as const;

export const CONNECTORS = [
  "bill-forensics",
  "forensics-efficiency",
  "efficiency-skeptic",
  "skeptic-auditor",
  "auditor-verified",
] as const;

function PipelineConnector({ id }: { id: string }) {
  return (
    <div
      data-connector={id}
      className="relative flex h-6 w-[44px] shrink-0 items-center"
      aria-hidden="true"
    >
      {/* Permanent horizontal dark connector line */}
      <div className="h-[3px] flex-1 bg-[#111111]" />
      {/* Permanent identical arrowhead pointing into next card */}
      <div className="h-0 w-0 shrink-0 border-y-[6px] border-l-[10px] border-y-transparent border-l-[#111111]" />
      {/* Small animated yellow data packet */}
      <span
        data-connector-packet={id}
        className="pointer-events-none absolute left-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-[#111111] bg-[#FFD719] opacity-0"
      />
    </div>
  );
}

export function PipelineStage({ phase, labels }: PipelineStageProps) {
  const verifiedSubtext =
    phase === "verified"
      ? "ALL EVIDENCE VERIFIED"
      : phase === "completing"
      ? "FINALIZING..."
      : "PENDING";

  return (
    <div className="relative flex h-[300px] w-[1240px] select-none items-center justify-center px-6">
      {/* CSS Flexbox Horizontal Pipeline: BILL -> FORENSICS -> EFFICIENCY -> SKEPTIC -> CHIEF AUDITOR -> VERIFIED */}
      <div className="flex w-full items-center justify-center">
        {/* 1. ELECTRICITY BILL */}
        <div
          data-bill-card
          className="flex h-[176px] w-[162px] shrink-0 flex-col items-center justify-between rounded-2xl border-[3px] border-[#111111] bg-white px-3 py-4 shadow-[5px_5px_0px_#111111]"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border-[3px] border-[#111111] bg-[#FFD719]">
            <FileText className="h-6 w-6 text-[#111111]" />
          </div>
          <div className="flex flex-col items-center text-center">
            <span className="font-mono text-xs font-black uppercase tracking-tight text-[#111111]">
              ELECTRICITY BILL
            </span>
            <span className="mt-1 font-mono text-[10px] font-bold text-[#111111]/65">
              1,420 kWh · ₹14,850
            </span>
          </div>
          <div className="h-2 w-full rounded-full border border-[#111111]/25 bg-[#FFD719]/40" />
        </div>

        <PipelineConnector id={CONNECTORS[0]} />

        {/* 2–5. FOUR HORIZONTAL AI AGENTS */}
        {AGENTS.map((agent, idx) => {
          const Icon = agent.icon;
          const title = labels[agent.id];
          const nextConnector = CONNECTORS[idx + 1];

          return (
            <div key={agent.id} className="contents">
              <div
                data-agent-card={agent.id}
                className="relative flex h-[176px] w-[162px] shrink-0 flex-col items-center justify-between rounded-2xl border-[3px] border-[#111111] bg-[#F4F1E8] px-3 py-4 shadow-[5px_5px_0px_#111111]"
              >
                <div
                  style={{ backgroundColor: agent.color }}
                  className={`relative flex h-12 w-12 items-center justify-center rounded-xl border-[3px] border-[#111111] ${agent.textClass}`}
                >
                  <div data-agent-icon={agent.id}>
                    <Icon className="h-6 w-6" />
                  </div>

                  <span
                    data-agent-check={agent.id}
                    className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#111111] bg-[#22C55E] opacity-0"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3] text-[#111111]" />
                  </span>
                </div>

                <span className="whitespace-nowrap text-center font-mono text-xs font-black uppercase text-[#111111]">
                  {title}
                </span>

                <div className="h-2 w-full overflow-hidden rounded-full border border-[#111111] bg-[#F4F1E8]">
                  <div
                    data-agent-progress={agent.id}
                    style={{ width: "0%", backgroundColor: agent.color }}
                    className="h-full"
                  />
                </div>
              </div>

              {nextConnector && <PipelineConnector id={nextConnector} />}
            </div>
          );
        })}

        {/* 6. VERIFIED RESULT */}
        <div
          data-verified-card
          className="flex h-[176px] w-[162px] shrink-0 flex-col items-center justify-between rounded-2xl border-[3px] border-[#111111] bg-[#F4F1E8] px-3 py-4 opacity-75 shadow-[5px_5px_0px_#111111]"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-[#111111] bg-white">
            <CheckCircle2
              data-verified-icon
              className="h-7 w-7 text-[#111111]/35"
            />
          </div>
          <div className="flex flex-col items-center text-center">
            <span className="font-mono text-xs font-black uppercase tracking-wider text-[#111111]">
              VERIFIED
            </span>
            <span
              data-verified-subtext
              className="mt-1 text-center font-mono text-[9px] font-black uppercase text-[#111111]/85"
            >
              {verifiedSubtext}
            </span>
          </div>
          <div className="h-2 w-full rounded-full border border-[#111111]/25 bg-white/60" />
        </div>
      </div>
    </div>
  );
}

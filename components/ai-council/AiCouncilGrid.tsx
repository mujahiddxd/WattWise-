"use client";

import { useState } from "react";
import { Search, Zap, Scale, ShieldCheck, ChevronDown, ChevronUp } from "lucide-react";
import { ExhibitBadge } from "@/components/ui/ExhibitBadge";
import type { AgentExecutionStatus, AgentFinding, AgentId, ClaimType } from "@/types";

interface AiCouncilGridProps {
  agents?: Record<AgentId, AgentFinding> | null;
  statuses: Record<AgentId, AgentExecutionStatus>;
}

const AGENT_STYLE: Record<
  AgentId,
  {
    name: string;
    role: string;
    headerBg: string;
    icon: typeof Search;
  }
> = {
  forensics: {
    name: "Forensics Agent",
    role: "Billing & Anomaly Forensics",
    headerBg: "bg-[#3B82F6] text-white",
    icon: Search,
  },
  efficiency: {
    name: "Tariff & Efficiency Agent",
    role: "Tariff Structure & Load Optimization",
    headerBg: "bg-[#22C55E] text-[#0A0A0A]",
    icon: Zap,
  },
  skeptic: {
    name: "Skeptic Agent",
    role: "Adversarial Assumption Checker",
    headerBg: "bg-[#FB923C] text-[#0A0A0A]",
    icon: Scale,
  },
  auditor: {
    name: "Chief Auditor",
    role: "Consolidated Verdict & Action Plan",
    headerBg: "bg-[#A855F7] text-white",
    icon: ShieldCheck,
  },
};

const CLAIM_PILL: Record<ClaimType, { label: string; cls: string }> = {
  confirmed_from_data: { label: "CONFIRMED", cls: "bg-[#22C55E] text-[#0A0A0A]" },
  possible_explanation: { label: "POSSIBLE", cls: "bg-[#FACC15] text-[#0A0A0A]" },
  requires_inspection: { label: "INSPECT", cls: "bg-[#FB923C] text-[#0A0A0A]" },
  user_reported: { label: "USER INPUT", cls: "bg-[#3B82F6] text-white" },
};

const STATUS_PILL: Record<AgentExecutionStatus, { label: string; cls: string }> = {
  waiting: { label: "WAITING", cls: "bg-white text-[#404040]" },
  investigating: { label: "INVESTIGATING...", cls: "bg-[#FACC15] text-[#0A0A0A]" },
  completed: { label: "COMPLETED", cls: "bg-white text-[#0A0A0A]" },
  failed: { label: "FAILED", cls: "bg-[#FF4D4D] text-[#0A0A0A]" },
};

export function AiCouncilGrid({ agents, statuses }: AiCouncilGridProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const order: AgentId[] = ["forensics", "efficiency", "skeptic", "auditor"];

  return (
    <section className="grid grid-cols-1 gap-5 md:grid-cols-2" aria-label="Four-Member AI Council">
      {order.map((id) => {
        const meta = AGENT_STYLE[id];
        const Icon = meta.icon;
        const status = statuses[id];
        const pill = STATUS_PILL[status];
        const finding = agents?.[id];
        const isOpen = Boolean(expanded[id]);

        return (
          <article key={id} className="card-brutal flex flex-col overflow-hidden bg-white">
            <header
              className={`flex items-center justify-between gap-2 border-b-2 border-[#0A0A0A] px-4 py-3 ${meta.headerBg}`}
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center border-2 border-[#0A0A0A] bg-white text-[#0A0A0A]">
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-bold uppercase leading-tight tracking-tight">
                    {meta.name}
                  </h3>
                  <p className="font-mono text-[10px] opacity-90">{meta.role}</p>
                </div>
              </div>
              <span
                className={`border-2 border-[#0A0A0A] px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${pill.cls}`}
              >
                {pill.label}
              </span>
            </header>

            <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
              {status === "waiting" && (
                <p className="font-mono text-xs text-[#404040]">
                  Queued — awaiting evidence dispatch.
                </p>
              )}

              {status === "investigating" && (
                <div className="space-y-2 py-2">
                  <div className="h-3 w-3/4 border border-[#0A0A0A] bg-[#FACC15]" />
                  <div className="h-3 w-full border border-[#0A0A0A] bg-[#F4F1EA]" />
                  <div className="h-3 w-5/6 border border-[#0A0A0A] bg-[#F4F1EA]" />
                </div>
              )}

              {status === "completed" && finding && (
                <>
                  <p className="border-l-[4px] border-[#0A0A0A] bg-[#F4F1EA] px-3 py-2 text-xs font-semibold leading-snug">
                    {finding.summary}
                  </p>

                  <ul className="space-y-2.5 text-xs leading-relaxed">
                    {finding.bullets.map((b, idx) => {
                      const cPill = CLAIM_PILL[b.claimType];
                      return (
                        <li key={idx} className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`border border-[#0A0A0A] px-1 py-0 font-mono text-[9px] font-bold uppercase ${cPill.cls}`}
                            >
                              {cPill.label}
                            </span>
                            {b.evidenceIds.map((eid) => (
                              <ExhibitBadge key={eid} id={eid} />
                            ))}
                          </div>
                          <p className="text-[#0A0A0A]">{b.text}</p>
                        </li>
                      );
                    })}
                  </ul>

                  {finding.limitations.length > 0 && (
                    <div className="border-t-2 border-dashed border-[#0A0A0A]/30 pt-2">
                      <button
                        type="button"
                        onClick={() => setExpanded((p) => ({ ...p, [id]: !p[id] }))}
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-[#404040] hover:text-[#0A0A0A]"
                      >
                        {isOpen ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        {isOpen ? "Hide Limitations" : "Expand Limitations"}
                      </button>
                      {isOpen && (
                        <ul className="mt-2 space-y-1 font-mono text-[11px] text-[#404040]">
                          {finding.limitations.map((lim, i) => (
                            <li key={i}>• {lim}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}

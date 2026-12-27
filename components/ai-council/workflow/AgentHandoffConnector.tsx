"use client";

import { ArrowRight } from "lucide-react";

interface AgentHandoffConnectorProps {
  active: boolean;
  color: string;
}

export function AgentHandoffConnector({ active, color }: AgentHandoffConnectorProps) {
  return (
    <div className="flex items-center justify-center py-1 lg:px-1 lg:py-0">
      <div className="flex items-center gap-1.5">
        <svg className="h-6 w-16" viewBox="0 0 64 24" aria-hidden="true">
          <path
            id={`handoff-${color}`}
            d="M 2 12 L 58 12"
            fill="none"
            stroke={active ? color : "#D4D4D4"}
            strokeWidth="3"
            strokeDasharray="6 5"
            style={
              active
                ? { animation: "wattwise-dash 0.75s linear infinite" }
                : undefined
            }
          />
          {active && (
            <circle r="4.5" fill="#FFD719" stroke="#0A0A0A" strokeWidth="1.5">
              <animateMotion dur="0.9s" repeatCount="indefinite">
                <mpath href={`#handoff-${color}`} />
              </animateMotion>
            </circle>
          )}
        </svg>
        <div
          style={{ backgroundColor: active ? color : "#F4F1EA" }}
          className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0A0A0A] transition-colors"
        >
          <ArrowRight className="h-3.5 w-3.5 text-[#0A0A0A]" />
        </div>
      </div>
    </div>
  );
}

"use client";

import { motion } from "framer-motion";
import { ScanText, GitCompare, BarChart3, Sparkles, Check } from "lucide-react";

interface AIAgentCouncilProps {
  /** Active during 5s - 9s */
  active: boolean;
  /** Converge toward center when transitioning to 3D Twin (9s - 10s) */
  converge?: boolean;
  /** Current timeline time in seconds */
  time: number;
}

const AGENTS = [
  {
    id: "ocr",
    label: "OCR Agent",
    icon: ScanText,
    left: 220,
    top: 125,
    color: "#FFD719",
    activateAt: 5.15,
    completeAt: 6.0,
    // Smooth curve from top-left agent (220, 125) directly to central bill (470, 250)
    path: "M 220 125 C 335 125, 385 225, 470 250",
  },
  {
    id: "change",
    label: "Change Detector",
    icon: GitCompare,
    left: 880,
    top: 125,
    color: "#FF4545",
    activateAt: 5.95,
    completeAt: 6.8,
    // Smooth curve from top-right agent (880, 125) directly to central bill (630, 250)
    path: "M 880 125 C 765 125, 715 225, 630 250",
  },
  {
    id: "usage",
    label: "Usage Analyst",
    icon: BarChart3,
    left: 220,
    top: 455,
    color: "#3985F5",
    activateAt: 6.75,
    completeAt: 7.6,
    // Smooth curve from bottom-left agent (220, 455) directly to central bill (470, 330)
    path: "M 220 455 C 335 455, 385 355, 470 330",
  },
  {
    id: "savings",
    label: "Savings Advisor",
    icon: Sparkles,
    left: 880,
    top: 455,
    color: "#20C878",
    activateAt: 7.55,
    completeAt: 8.4,
    // Smooth curve from bottom-right agent (880, 455) directly to central bill (630, 330)
    path: "M 880 455 C 765 455, 715 355, 630 330",
  },
];

export function AIAgentCouncil({
  active,
  converge = false,
  time,
}: AIAgentCouncilProps) {
  if (!active && !converge) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {/* Direct Curved SVG Paths from each Agent to the Central Electricity Bill */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1100 580"
        preserveAspectRatio="none"
      >
        <defs>
          <filter id="agent-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {AGENTS.map((agent, idx) => {
          const isActivated = time >= agent.activateAt || converge;
          const pathId = `agent-curve-${agent.id}`;

          return (
            <g key={agent.id}>
              {/* Subtle dark outline for brutalist contrast */}
              <motion.path
                d={agent.path}
                fill="none"
                stroke="#111111"
                strokeWidth="6"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{
                  pathLength: isActivated ? 1 : 0,
                  opacity: converge ? 0.2 : isActivated ? 0.22 : 0,
                }}
                transition={{ duration: 0.45, ease: "easeOut" }}
              />

              {/* Primary Yellow Curved Connection */}
              <motion.path
                id={pathId}
                d={agent.path}
                fill="none"
                stroke="#FFD719"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray="10 8"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{
                  pathLength: isActivated ? 1 : 0,
                  opacity: converge ? 0.25 : isActivated ? 1 : 0,
                  strokeDashoffset: [0, -36],
                }}
                transition={{
                  pathLength: { duration: 0.45, ease: "easeOut" },
                  opacity: { duration: 0.3 },
                  strokeDashoffset: { duration: 1.2, repeat: Infinity, ease: "linear" },
                }}
              />

              {/* Glowing Data Particles traveling from Agent to Central Bill */}
              {isActivated && !converge && (
                <>
                  <circle
                    r="6"
                    fill="#FFD719"
                    stroke="#111111"
                    strokeWidth="2"
                    filter="url(#agent-glow)"
                  >
                    <animateMotion
                      dur="1.35s"
                      repeatCount="indefinite"
                      begin={`${idx * 0.2}s`}
                    >
                      <mpath href={`#${pathId}`} />
                    </animateMotion>
                  </circle>
                  <circle
                    r="4"
                    fill="#3985F5"
                    stroke="#111111"
                    strokeWidth="1.5"
                  >
                    <animateMotion
                      dur="1.35s"
                      repeatCount="indefinite"
                      begin={`${idx * 0.2 + 0.65}s`}
                    >
                      <mpath href={`#${pathId}`} />
                    </animateMotion>
                  </circle>
                </>
              )}
            </g>
          );
        })}
      </svg>

      {/* Four Sequentially Activated AI Agents in a Balanced Diamond Layout */}
      {AGENTS.map((agent, idx) => {
        const Icon = agent.icon;
        const isActivated = time >= agent.activateAt || converge;
        const isCompleted = time >= agent.completeAt || converge;

        return (
          <motion.div
            key={agent.id}
            initial={{ scale: 0, opacity: 0, left: 550, top: 290 }}
            animate={
              converge
                ? { scale: 0.4, left: 550, top: 290, opacity: 0 }
                : isActivated
                ? { scale: 1, left: agent.left, top: agent.top, opacity: 1 }
                : { scale: 0.85, left: agent.left, top: agent.top, opacity: 0.35 }
            }
            transition={{
              type: "spring",
              stiffness: 190,
              damping: 16,
            }}
            style={{ transform: "translate(-50%, -50%)" }}
            className="absolute flex flex-col items-center gap-2"
          >
            <motion.div
              animate={
                isActivated
                  ? { y: [0, -6, 0] }
                  : { y: 0 }
              }
              transition={{
                duration: 2.2,
                repeat: Infinity,
                ease: "easeInOut",
                delay: idx * 0.25,
              }}
              style={{
                backgroundColor: agent.color,
                boxShadow: isActivated
                  ? "6px 6px 0px #111111, 0 0 22px rgba(255, 215, 25, 0.65)"
                  : "4px 4px 0px #111111",
              }}
              className="relative flex h-20 w-20 items-center justify-center rounded-2xl border-[3px] border-[#111111] transition-shadow duration-300"
            >
              <Icon className="h-9 w-9 text-[#111111]" />

              {/* Small Green Checkmark after completing analysis */}
              {isCompleted && !converge && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 320, damping: 16 }}
                  className="absolute -right-2.5 -top-2.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#111111] bg-[#20C878] shadow-[2px_2px_0px_#111111]"
                >
                  <Check className="h-4 w-4 stroke-[3] text-[#111111]" />
                </motion.div>
              )}
            </motion.div>

            <span className="whitespace-nowrap rounded-lg border-2 border-[#111111] bg-[#F4F1E8] px-3 py-1 font-mono text-xs font-black tracking-tight text-[#111111] shadow-[3px_3px_0px_#111111]">
              {agent.label}
            </span>
          </motion.div>
        );
      })}
    </div>
  );
}

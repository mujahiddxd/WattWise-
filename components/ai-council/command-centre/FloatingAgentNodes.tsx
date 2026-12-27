"use client";

import { motion } from "framer-motion";
import { Search, Zap, Scale, ShieldCheck, Check, AlertTriangle } from "lucide-react";

interface FloatingAgentNodesProps {
  /** Timeline time in seconds (0 - 10, active 0 - 8s) */
  time: number;
  labels: {
    forensics: string;
    efficiency: string;
    skeptic: string;
    auditor: string;
  };
}

export function FloatingAgentNodes({ time, labels }: FloatingAgentNodesProps) {
  // Phase 1 (0-1s): All 4 agents activate simultaneously
  const isActivated = time >= 0.05;
  // Phase 3 (3-5s): Cross-verification & completion
  const isWarning = time >= 3.2 && time < 4.3;
  const isCompleted = time >= 4.5;
  const isAuditorReceiving = time >= 5 && time < 8;

  const nodes = [
    {
      id: "forensics",
      label: labels.forensics,
      icon: Search,
      left: 210,
      top: 140,
      color: "#3B82F6",
      textColor: "text-white",
    },
    {
      id: "efficiency",
      label: labels.efficiency,
      icon: Zap,
      left: 210,
      top: 440,
      color: "#22C55E",
      textColor: "text-[#111111]",
    },
    {
      id: "skeptic",
      label: labels.skeptic,
      icon: Scale,
      left: 890,
      top: 140,
      color: "#FB923C",
      textColor: "text-[#111111]",
    },
    {
      id: "auditor",
      label: labels.auditor,
      icon: ShieldCheck,
      left: 890,
      top: 440,
      color: "#A855F7",
      textColor: "text-white",
    },
  ];

  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      {nodes.map((node, idx) => {
        const Icon = node.icon;
        const showSkepticWarning = node.id === "skeptic" && isWarning;
        const showAuditorPulse = node.id === "auditor" && isAuditorReceiving;

        return (
          <motion.div
            key={node.id}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{
              scale: isActivated ? 1 : 0.5,
              opacity: isActivated ? 1 : 0,
            }}
            transition={{
              type: "spring",
              stiffness: 240,
              damping: 18,
              delay: idx * 0.05,
            }}
            style={{
              left: node.left,
              top: node.top,
              transform: "translate(-50%, -50%)",
            }}
            className="absolute flex flex-col items-center gap-2"
          >
            <div className="relative flex h-24 w-24 items-center justify-center">
              {/* Rotating Ring */}
              <motion.div
                animate={{ rotate: idx % 2 === 0 ? 360 : -360 }}
                transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
                style={{
                  borderColor: showSkepticWarning ? "#EF4444" : node.color,
                }}
                className="absolute inset-0 rounded-full border-[3px] border-dashed"
              />

              {/* Auditor / Warning Pulse */}
              {(showAuditorPulse || showSkepticWarning) && (
                <motion.div
                  animate={{ scale: [1, 1.35, 1], opacity: [0.8, 0, 0.8] }}
                  transition={{ duration: 0.7, repeat: Infinity }}
                  style={{
                    borderColor: showSkepticWarning ? "#EF4444" : "#A855F7",
                  }}
                  className="absolute inset-0 rounded-full border-4"
                />
              )}

              {/* Illuminated Agent Orb */}
              <div
                style={{
                  backgroundColor: showSkepticWarning ? "#EF4444" : node.color,
                  boxShadow: `5px 5px 0px #111111, 0 0 22px ${node.color}88`,
                }}
                className={`relative flex h-18 w-18 h-[72px] w-[72px] items-center justify-center rounded-full border-[3px] border-[#111111] transition-colors ${
                  showSkepticWarning ? "text-white" : node.textColor
                }`}
              >
                {showSkepticWarning ? (
                  <AlertTriangle className="h-8 w-8 animate-bounce" />
                ) : (
                  <Icon className="h-8 w-8" />
                )}

                {/* Completed Green Checkmark */}
                {isCompleted && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 320, damping: 14 }}
                    className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#111111] bg-[#22C55E]"
                  >
                    <Check className="h-4 w-4 stroke-[3] text-[#111111]" />
                  </motion.span>
                )}
              </div>
            </div>

            <span className="whitespace-nowrap rounded-full border-2 border-[#111111] bg-white px-3 py-0.5 font-mono text-xs font-black uppercase text-[#111111] shadow-[3px_3px_0px_#111111]">
              {node.label}
            </span>
          </motion.div>
        );
      })}
    </div>
  );
}

"use client";

import { motion } from "framer-motion";
import { Scale, Check, AlertTriangle } from "lucide-react";

interface SkepticAgentCardProps {
  title: string;
  activeLabel: string;
  doneLabel: string;
  tags: string[];
  time: number;
}

export function SkepticAgentCard({
  title,
  activeLabel,
  doneLabel,
  tags,
  time,
}: SkepticAgentCardProps) {
  const isWaiting = time < 6;
  const isActive = time >= 6 && time < 9;
  const isDone = time >= 9;
  const showWarningPulse = time >= 7.1 && time < 8.1;

  return (
    <motion.div
      animate={
        isActive
          ? { scale: 1.02, boxShadow: "6px 6px 0px #0A0A0A, 0 0 20px rgba(251,146,60,0.4)" }
          : { scale: 1, boxShadow: isWaiting ? "2px 2px 0px #0A0A0A" : "4px 4px 0px #0A0A0A" }
      }
      transition={{ duration: 0.3 }}
      className={`relative overflow-hidden rounded-xl border-[3px] border-[#0A0A0A] p-4 transition-colors ${
        isActive
          ? "bg-[#FFF7ED]"
          : isDone
          ? "bg-[#F0FDF4]"
          : "bg-[#F4F1EA] opacity-80"
      }`}
    >
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {/* Orange Scanning Ring */}
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#0A0A0A] bg-[#FB923C] text-[#0A0A0A]">
            {isActive && (
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }}
                className="pointer-events-none absolute -inset-1 rounded-xl border-2 border-dashed border-[#FB923C]"
              />
            )}
            <Scale className="h-5 w-5" />
          </div>
          <span className="font-mono text-xs font-black uppercase text-[#0A0A0A]">
            {title}
          </span>
        </div>

        {isDone ? (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 280, damping: 16 }}
            className="inline-flex items-center gap-1 rounded-full border-2 border-[#0A0A0A] bg-[#22C55E] px-2.5 py-0.5 font-mono text-[10px] font-black text-[#0A0A0A]"
          >
            <Check className="h-3 w-3 stroke-[3]" />
            VERIFIED
          </motion.span>
        ) : showWarningPulse ? (
          <motion.span
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 0.5, repeat: Infinity }}
            className="inline-flex items-center gap-1 rounded-full border-2 border-[#0A0A0A] bg-[#EF4444] px-2.5 py-0.5 font-mono text-[10px] font-black text-white"
          >
            <AlertTriangle className="h-3 w-3" />
            CHECK
          </motion.span>
        ) : isActive ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0A0A0A] bg-[#FFD719] px-2.5 py-0.5 font-mono text-[10px] font-black text-[#0A0A0A]">
            <span className="h-2 w-2 animate-ping rounded-full bg-[#0A0A0A]" />
            AUDITING
          </span>
        ) : (
          <span className="rounded-full border border-[#0A0A0A]/40 bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#606060]">
            WAITING
          </span>
        )}
      </div>

      {/* Cross-Verification Comparison Visual (2 Evidence Pieces) */}
      {!isWaiting && (
        <div className="relative z-10 mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-lg border-2 border-[#0A0A0A] bg-white p-2">
          <motion.div
            animate={isActive ? { x: [0, 3, 0] } : {}}
            transition={{ duration: 1, repeat: Infinity }}
            className="rounded border border-[#0A0A0A] bg-[#EFF6FF] px-2 py-1 text-center font-mono text-[10px] font-black text-[#0A0A0A]"
          >
            BILL CLUE
          </motion.div>

          <motion.div
            animate={
              showWarningPulse
                ? { backgroundColor: "#EF4444", scale: [1, 1.2, 1] }
                : isDone
                ? { backgroundColor: "#22C55E" }
                : { backgroundColor: "#FB923C" }
            }
            transition={{ duration: 0.4 }}
            className="flex h-6 w-6 items-center justify-center rounded-full border border-[#0A0A0A] font-mono text-[10px] font-black text-white"
          >
            {isDone ? "✓" : "⇄"}
          </motion.div>

          <motion.div
            animate={isActive ? { x: [0, -3, 0] } : {}}
            transition={{ duration: 1, repeat: Infinity }}
            className="rounded border border-[#0A0A0A] bg-[#ECFDF5] px-2 py-1 text-center font-mono text-[10px] font-black text-[#0A0A0A]"
          >
            LOAD DATA
          </motion.div>
        </div>
      )}

      <p className="relative z-10 mt-2.5 font-mono text-[11px] font-bold text-[#404040]">
        {isWaiting ? "Waiting for handoff..." : isDone ? doneLabel : activeLabel}
      </p>

      {!isWaiting && (
        <div className="relative z-10 mt-2 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#0A0A0A]"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
}

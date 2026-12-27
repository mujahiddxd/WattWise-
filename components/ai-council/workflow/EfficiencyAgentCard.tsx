"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Zap, Check } from "lucide-react";

interface EfficiencyAgentCardProps {
  title: string;
  activeLabel: string;
  doneLabel: string;
  tags: string[];
  time: number;
}

const MINI_BARS = [42, 68, 90, 56];

export function EfficiencyAgentCard({
  title,
  activeLabel,
  doneLabel,
  tags,
  time,
}: EfficiencyAgentCardProps) {
  const isWaiting = time < 3;
  const isActive = time >= 3 && time < 6;
  const isDone = time >= 6;
  const [kwhCount, setKwhCount] = useState(0);

  useEffect(() => {
    if (isWaiting) {
      setKwhCount(0);
      return;
    }
    if (isDone) {
      setKwhCount(1420);
      return;
    }
    const progress = Math.min(Math.max((time - 3) / 2.6, 0), 1);
    setKwhCount(Math.round(1420 * progress));
  }, [time, isWaiting, isDone]);

  return (
    <motion.div
      animate={
        isActive
          ? { scale: 1.01, boxShadow: "6px 6px 0px #0A0A0A, 0 0 18px rgba(34,197,94,0.35)" }
          : { scale: 1, boxShadow: isWaiting ? "2px 2px 0px #0A0A0A" : "4px 4px 0px #0A0A0A" }
      }
      transition={{ duration: 0.3 }}
      className={`relative overflow-hidden rounded-xl border-[3px] border-[#0A0A0A] p-4 transition-colors ${
        isActive
          ? "bg-[#ECFDF5]"
          : isDone
          ? "bg-[#F0FDF4]"
          : "bg-[#F4F1EA] opacity-80"
      }`}
    >
      {/* Green energy particles flowing into the agent */}
      {isActive &&
        [0, 1, 2].map((i) => (
          <motion.span
            key={i}
            initial={{ x: -20, y: 12 + i * 16, opacity: 0 }}
            animate={{ x: [0, 52], opacity: [0, 1, 0] }}
            transition={{
              duration: 1.1,
              repeat: Infinity,
              delay: i * 0.3,
              ease: "easeOut",
            }}
            className="pointer-events-none absolute left-1 top-3 h-2 w-2 rounded-full border border-[#0A0A0A] bg-[#22C55E]"
          />
        ))}

      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#0A0A0A] bg-[#22C55E] text-[#0A0A0A]">
            {isActive && (
              <motion.span
                animate={{ scale: [1, 1.35, 1], opacity: [0.75, 0, 0.75] }}
                transition={{ duration: 1.2, repeat: Infinity }}
                className="pointer-events-none absolute inset-0 rounded-lg border-2 border-[#22C55E]"
              />
            )}
            <Zap className="h-5 w-5 fill-[#0A0A0A]" />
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
            DONE
          </motion.span>
        ) : isActive ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0A0A0A] bg-[#FFD719] px-2.5 py-0.5 font-mono text-[10px] font-black text-[#0A0A0A]">
            <span className="h-2 w-2 animate-ping rounded-full bg-[#0A0A0A]" />
            ANALYZING
          </span>
        ) : (
          <span className="rounded-full border border-[#0A0A0A]/40 bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#606060]">
            QUEUED
          </span>
        )}
      </div>

      {/* Animated Electricity Waveform + Mini Consumption Bars + Counting kWh */}
      {!isWaiting && (
        <div className="relative z-10 mt-3 flex items-center justify-between gap-3 rounded-lg border-2 border-[#0A0A0A] bg-white px-3 py-2">
          {/* Animated Waveform SVG */}
          <svg className="h-6 w-20 shrink-0" viewBox="0 0 80 24">
            <motion.path
              d="M 2 12 L 14 12 L 20 4 L 28 20 L 36 6 L 44 18 L 52 10 L 60 12 L 78 12"
              fill="none"
              stroke="#22C55E"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.2, repeat: isActive ? Infinity : 0, ease: "linear" }}
            />
          </svg>

          {/* Mini Bar Chart */}
          <div className="flex h-6 items-end gap-1">
            {MINI_BARS.map((h, i) => (
              <motion.div
                key={i}
                initial={{ height: 2 }}
                animate={{ height: `${Math.round((h / 100) * 22)}px` }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="w-2 rounded-t-sm border border-[#0A0A0A] bg-[#22C55E]"
              />
            ))}
          </div>

          {/* Usage Counter */}
          <span className="font-mono text-xs font-black text-[#0A0A0A]">
            {kwhCount.toLocaleString()} kWh
          </span>
        </div>
      )}

      <p className="relative z-10 mt-2 font-mono text-[11px] font-bold text-[#404040]">
        {isWaiting ? "Waiting for Forensics..." : isDone ? doneLabel : activeLabel}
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

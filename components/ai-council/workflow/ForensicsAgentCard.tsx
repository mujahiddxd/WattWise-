"use client";

import { motion } from "framer-motion";
import { Search, Check } from "lucide-react";

interface ForensicsAgentCardProps {
  title: string;
  activeLabel: string;
  doneLabel: string;
  tags: string[];
  /** Current timeline time (0 - 15s) */
  time: number;
}

export function ForensicsAgentCard({
  title,
  activeLabel,
  doneLabel,
  tags,
  time,
}: ForensicsAgentCardProps) {
  const isActive = time >= 0 && time < 3;
  const isDone = time >= 3;

  return (
    <motion.div
      animate={
        isActive
          ? { scale: 1.01, boxShadow: "6px 6px 0px #0A0A0A, 0 0 18px rgba(59,130,246,0.35)" }
          : { scale: 1, boxShadow: "4px 4px 0px #0A0A0A" }
      }
      transition={{ duration: 0.3 }}
      className={`relative overflow-hidden rounded-xl border-[3px] border-[#0A0A0A] p-4 transition-colors ${
        isActive
          ? "bg-[#EFF6FF]"
          : isDone
          ? "bg-[#F0FDF4]"
          : "bg-[#F4F1EA]"
      }`}
    >
      {/* Document scanning line moving through the card while active */}
      {isActive && (
        <motion.div
          initial={{ top: "0%" }}
          animate={{ top: ["0%", "100%", "0%"] }}
          transition={{ duration: 2.1, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute left-0 right-0 h-1 bg-[#3B82F6]/60 shadow-[0_0_10px_#3B82F6]"
        />
      )}

      {/* Tiny blue evidence particles entering the card */}
      {isActive &&
        [0, 1, 2].map((i) => (
          <motion.span
            key={i}
            initial={{ x: -24, y: 14 + i * 16, opacity: 0, scale: 0.5 }}
            animate={{ x: [0, 48], opacity: [0, 1, 0], scale: [0.6, 1, 0.5] }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              delay: i * 0.35,
              ease: "easeOut",
            }}
            className="pointer-events-none absolute left-2 top-4 h-2 w-2 rounded-full border border-[#0A0A0A] bg-[#3B82F6]"
          />
        ))}

      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {/* Blue Icon with pulsing glowing ring + rotating magnifying glass */}
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#0A0A0A] bg-[#3B82F6] text-white">
            {isActive && (
              <motion.span
                animate={{ scale: [1, 1.38, 1], opacity: [0.75, 0, 0.75] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute inset-0 rounded-lg border-2 border-[#3B82F6]"
              />
            )}
            <motion.div
              animate={isActive ? { rotate: [0, -18, 18, 0] } : { rotate: 0 }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            >
              <Search className="h-5 w-5" />
            </motion.div>
          </div>

          <span className="font-mono text-xs font-black uppercase text-[#0A0A0A]">
            {title}
          </span>
        </div>

        {/* Status / Verification Checkmark */}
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
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0A0A0A] bg-[#FFD719] px-2.5 py-0.5 font-mono text-[10px] font-black text-[#0A0A0A]">
            <span className="h-2 w-2 animate-ping rounded-full bg-[#0A0A0A]" />
            SCANNING
          </span>
        )}
      </div>

      <p className="relative z-10 mt-2.5 font-mono text-[11px] font-bold text-[#404040]">
        {isDone ? doneLabel : activeLabel}
      </p>

      {/* Staggered Evidence Chips */}
      <div className="relative z-10 mt-2.5 flex flex-wrap gap-1.5">
        {tags.map((tag, idx) => (
          <motion.span
            key={tag}
            initial={{ opacity: 0, y: 6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.3 + idx * 0.25, duration: 0.3 }}
            className="rounded-full border border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#0A0A0A]"
          >
            {tag}
          </motion.span>
        ))}
      </div>
    </motion.div>
  );
}

"use client";

import { motion } from "framer-motion";
import { ShieldCheck, Check, FileCheck2 } from "lucide-react";

interface ChiefAuditorCardProps {
  title: string;
  activeLabel: string;
  doneLabel: string;
  tags: string[];
  time: number;
}

export function ChiefAuditorCard({
  title,
  activeLabel,
  doneLabel,
  tags,
  time,
}: ChiefAuditorCardProps) {
  const isWaiting = time < 9;
  const isActive = time >= 9 && time < 12;
  const isDone = time >= 12;

  return (
    <motion.div
      animate={
        isDone
          ? { scale: 1.02, boxShadow: "6px 6px 0px #0A0A0A, 0 0 22px rgba(34,197,94,0.4)" }
          : isActive
          ? { scale: 1.02, boxShadow: "6px 6px 0px #0A0A0A, 0 0 22px rgba(168,85,247,0.45)" }
          : { scale: 1, boxShadow: isWaiting ? "2px 2px 0px #0A0A0A" : "4px 4px 0px #0A0A0A" }
      }
      transition={{ duration: 0.35 }}
      className={`relative overflow-hidden rounded-xl border-[3px] border-[#0A0A0A] p-4 transition-colors ${
        isActive
          ? "bg-[#FAF5FF]"
          : isDone
          ? "bg-[#F0FDF4]"
          : "bg-[#F4F1EA] opacity-80"
      }`}
    >
      {/* Expanding Purple Energy Pulse */}
      {isActive && (
        <motion.div
          initial={{ scale: 0.4, opacity: 0.6 }}
          animate={{ scale: 2.2, opacity: 0 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
          className="pointer-events-none absolute left-6 top-6 h-12 w-12 rounded-full border-2 border-[#A855F7]"
        />
      )}

      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#0A0A0A] bg-[#A855F7] text-white">
            {/* Rotating verification seal */}
            {(isActive || isDone) && (
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
                className="pointer-events-none absolute -inset-1 rounded-xl border-2 border-dashed border-[#A855F7]"
              />
            )}
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span className="font-mono text-xs font-black uppercase text-[#0A0A0A]">
            {title}
          </span>
        </div>

        {isDone ? (
          <motion.span
            initial={{ scale: 0, rotate: -10 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 14 }}
            className="inline-flex items-center gap-1 rounded-full border-2 border-[#0A0A0A] bg-[#22C55E] px-3 py-0.5 font-mono text-[10px] font-black text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A]"
          >
            <Check className="h-3.5 w-3.5 stroke-[3]" />
            VERIFIED
          </motion.span>
        ) : isActive ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0A0A0A] bg-[#FFD719] px-2.5 py-0.5 font-mono text-[10px] font-black text-[#0A0A0A]">
            <span className="h-2 w-2 animate-ping rounded-full bg-[#0A0A0A]" />
            FINALIZING
          </span>
        ) : (
          <span className="rounded-full border border-[#0A0A0A]/40 bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#606060]">
            WAITING
          </span>
        )}
      </div>

      {/* 3 Evidence Tokens Merging into 1 Central Document */}
      {!isWaiting && (
        <div className="relative z-10 mt-3 flex items-center justify-between rounded-lg border-2 border-[#0A0A0A] bg-white px-3 py-2">
          <div className="flex items-center gap-1.5">
            {["#3B82F6", "#22C55E", "#FB923C"].map((clr, idx) => (
              <motion.span
                key={clr}
                animate={
                  isActive
                    ? { x: [0, 10, 0], scale: [1, 0.85, 1] }
                    : { x: 0, scale: 1 }
                }
                transition={{
                  duration: 1.1,
                  repeat: isActive ? Infinity : 0,
                  delay: idx * 0.15,
                }}
                style={{ backgroundColor: clr }}
                className="h-3.5 w-3.5 rounded-full border border-[#0A0A0A]"
              />
            ))}
          </div>

          <span className="font-mono text-[10px] font-black text-[#0A0A0A]">
            →
          </span>

          <div className="flex items-center gap-1.5 rounded border border-[#0A0A0A] bg-[#F4F1EA] px-2 py-0.5">
            <FileCheck2
              className={`h-4 w-4 ${isDone ? "text-[#22C55E]" : "text-[#A855F7]"}`}
            />
            <span className="font-mono text-[10px] font-black text-[#0A0A0A]">
              {isDone ? "AUDIT SEALED" : "MERGING"}
            </span>
          </div>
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

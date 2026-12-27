"use client";

import { motion } from "framer-motion";
import { Zap, CheckCircle2, ShieldCheck } from "lucide-react";

interface CentralHoloBillProps {
  /** Timeline time in seconds (0 - 18) */
  time: number;
}

const FRAGMENTS = [
  { id: "kwh", label: "1,420 kWh", x: -175, y: -95, delay: 0.4 },
  { id: "amt", label: "₹14,850", x: 175, y: -85, delay: 0.9 },
  { id: "days", label: "+4 DAYS", x: 170, y: 95, delay: 1.4 },
];

export function CentralHoloBill({ time }: CentralHoloBillProps) {
  const isScanning = (time >= 0.4 && time < 3.5) || (time >= 7 && time < 8.5);
  const isFinalVerified = time >= 15;
  const showFragments = time >= 1.2 && time < 15;

  return (
    <div
      className="relative z-20 flex items-center justify-center"
      style={{ perspective: 1100 }}
    >
      {/* Holographic Ambient Halo */}
      <motion.div
        animate={{
          scale: isFinalVerified ? [1, 1.15, 1] : [0.95, 1.05, 0.95],
          opacity: isFinalVerified ? [0.65, 0.9, 0.65] : [0.35, 0.6, 0.35],
        }}
        transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
        className={`pointer-events-none absolute h-[340px] w-[320px] rounded-full blur-2xl ${
          isFinalVerified ? "bg-[#22C55E]/35" : "bg-[#3B82F6]/25"
        }`}
      />

      {/* Rotating Holographic Verification Seal in Scene 4 (15-18s) */}
      {isFinalVerified && (
        <motion.div
          initial={{ scale: 0, rotate: -90, opacity: 0 }}
          animate={{ scale: 1, rotate: 360, opacity: 1 }}
          transition={{
            scale: { type: "spring", stiffness: 180, damping: 16 },
            rotate: { duration: 14, repeat: Infinity, ease: "linear" },
          }}
          className="pointer-events-none absolute h-[370px] w-[370px] rounded-full border-4 border-dashed border-[#22C55E]"
        />
      )}

      {/* Floating Evidence Fragments around the Bill */}
      {showFragments &&
        FRAGMENTS.map((frag) => (
          <motion.div
            key={frag.id}
            initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
            animate={{
              x: frag.x,
              y: [frag.y, frag.y - 8, frag.y],
              scale: 1,
              opacity: 0.95,
            }}
            transition={{
              scale: { type: "spring", stiffness: 200, damping: 16, delay: frag.delay },
              x: { type: "spring", stiffness: 160, damping: 18, delay: frag.delay },
              y: { duration: 2.8, repeat: Infinity, ease: "easeInOut", delay: frag.delay },
              opacity: { duration: 0.3, delay: frag.delay },
            }}
            className="pointer-events-none absolute z-30 rounded-lg border-2 border-[#111111] bg-white px-2.5 py-1 font-mono text-[11px] font-black text-[#111111] shadow-[3px_3px_0px_#111111]"
          >
            {frag.label}
          </motion.div>
        ))}

      {/* 3D Floating Electricity Bill / Evidence Document */}
      <motion.div
        initial={{ scale: 0.4, rotateX: 35, rotateY: -35, opacity: 0 }}
        animate={
          isFinalVerified
            ? {
                scale: 1.06,
                rotateX: 0,
                rotateY: 0,
                y: 0,
                opacity: 1,
              }
            : {
                scale: 1,
                rotateX: [4, -4, 4],
                rotateY: [-8, 8, -8],
                y: [-6, 6, -6],
                opacity: 1,
              }
        }
        transition={
          isFinalVerified
            ? { type: "spring", stiffness: 180, damping: 16 }
            : {
                scale: { type: "spring", stiffness: 150, damping: 16 },
                opacity: { duration: 0.5 },
                rotateX: { duration: 6, repeat: Infinity, ease: "easeInOut" },
                rotateY: { duration: 7, repeat: Infinity, ease: "easeInOut" },
                y: { duration: 3.4, repeat: Infinity, ease: "easeInOut" },
              }
        }
        style={{ transformStyle: "preserve-3d" }}
        className={`relative z-20 w-[235px] overflow-hidden rounded-2xl border-[3px] border-[#111111] p-5 transition-colors duration-500 ${
          isFinalVerified
            ? "bg-[#ECFDF5] shadow-[10px_10px_0px_#111111,0_0_32px_rgba(34,197,94,0.45)]"
            : "bg-[#F4F1E8] shadow-[10px_10px_0px_#111111,0_0_24px_rgba(59,130,246,0.28)]"
        }`}
      >
        {/* Header */}
        <div className="mb-3 flex items-center justify-between border-b-2 border-[#111111] pb-2">
          <div className="flex items-center gap-1.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md border-2 border-[#111111] bg-[#FFD719]">
              {isFinalVerified ? (
                <ShieldCheck className="h-4 w-4 text-[#111111]" />
              ) : (
                <Zap className="h-4 w-4 fill-[#111111] text-[#111111]" />
              )}
            </div>
            <span className="font-mono text-xs font-black tracking-wider text-[#111111]">
              {isFinalVerified ? "AUDIT EXHIBIT" : "POWER BILL"}
            </span>
          </div>
          <span className="rounded border border-[#111111] bg-white px-1.5 py-0.5 font-mono text-[9px] font-black text-[#111111]">
            {isFinalVerified ? "SEALED" : "LIVE"}
          </span>
        </div>

        {/* Bill Visual Data */}
        <div className="space-y-2.5">
          <div className="rounded-lg border-2 border-[#111111] bg-white p-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[9px] font-bold text-[#111111]/60">
                USAGE
              </span>
              <span className="font-mono text-xs font-black text-[#111111]">
                1,420 kWh
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#111111]/10">
              <motion.div
                animate={{ width: isFinalVerified ? "55%" : ["65%", "88%", "65%"] }}
                transition={{ duration: 2.2, repeat: isFinalVerified ? 0 : Infinity }}
                className={`h-full ${isFinalVerified ? "bg-[#22C55E]" : "bg-[#3B82F6]"}`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="h-2 w-full rounded-sm bg-[#111111]/15" />
            <div className="h-2 w-3/4 rounded-sm bg-[#111111]/15" />
          </div>

          <div className="flex items-center justify-between border-t-2 border-dashed border-[#111111]/30 pt-2">
            <span className="font-mono text-[10px] font-bold text-[#111111]/70">
              BILLED
            </span>
            <span className="font-mono text-base font-black text-[#111111]">
              ₹14,850
            </span>
          </div>
        </div>

        {/* Blue Holographic Scanning Beam */}
        {isScanning && !isFinalVerified && (
          <motion.div
            initial={{ top: "-8%" }}
            animate={{ top: ["-8%", "105%", "-8%"] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute left-0 right-0 flex flex-col"
          >
            <div className="h-1 w-full bg-[#3B82F6] shadow-[0_0_16px_4px_#3B82F6]" />
            <div className="h-10 w-full bg-[#3B82F6]/20" />
          </motion.div>
        )}

        {/* Giant Green Checkmark + VERIFIED Spring Stamp in Scene 4 */}
        {isFinalVerified && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 14 }}
            className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#22C55E]/90 backdrop-blur-[1px]"
          >
            <motion.div
              initial={{ scale: 0, rotate: -25 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.1 }}
              className="flex h-20 w-20 items-center justify-center rounded-full border-[4px] border-[#111111] bg-white shadow-[5px_5px_0px_#111111]"
            >
              <CheckCircle2 className="h-12 w-12 text-[#22C55E]" />
            </motion.div>
            <motion.span
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 240, damping: 16, delay: 0.2 }}
              className="mt-3 rounded-full border-[3px] border-[#111111] bg-[#FFD719] px-5 py-1 font-mono text-sm font-black tracking-widest text-[#111111] shadow-[4px_4px_0px_#111111]"
            >
              VERIFIED
            </motion.span>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

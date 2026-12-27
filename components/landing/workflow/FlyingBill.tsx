"use client";

import { motion } from "framer-motion";
import { Zap, CheckCircle2 } from "lucide-react";

interface FlyingBillProps {
  /** Current timeline time in seconds (0 - 15) */
  time: number;
}

export function FlyingBill({ time }: FlyingBillProps) {
  const isScanning = time >= 2 && time < 5;
  const isVerified = time >= 4.4;
  const isPortalVisible = time >= 1.1 && time < 5.2;
  const isCompactCenter = time >= 5 && time < 9;
  const isHidden = time >= 9;

  if (isHidden) return null;

  return (
    <div className="relative flex items-center justify-center" style={{ perspective: 1000 }}>
      {/* Yellow circular scanning portal */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={
          isPortalVisible
            ? { scale: 1, opacity: 1, rotate: 360, x: isScanning ? -140 : 0 }
            : { scale: 0.7, opacity: 0, x: isScanning ? -140 : 0 }
        }
        transition={{
          scale: { type: "spring", stiffness: 220, damping: 18 },
          opacity: { duration: 0.3 },
          x: { type: "spring", stiffness: 160, damping: 18 },
          rotate: { duration: 12, repeat: Infinity, ease: "linear" },
        }}
        className="pointer-events-none absolute h-[460px] w-[460px] rounded-full border-4 border-dashed border-[#FFD719] bg-[#FFD719]/10"
      />

      {/* Secondary inner portal ring */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={
          isPortalVisible
            ? { scale: 1, opacity: 0.85, rotate: -360, x: isScanning ? -140 : 0 }
            : { scale: 0.6, opacity: 0, x: isScanning ? -140 : 0 }
        }
        transition={{
          scale: { duration: 0.4 },
          opacity: { duration: 0.3 },
          x: { type: "spring", stiffness: 160, damping: 18 },
          rotate: { duration: 18, repeat: Infinity, ease: "linear" },
        }}
        className="pointer-events-none absolute h-[380px] w-[380px] rounded-full border-2 border-[#111111]/30"
      />

      {/* Soft yellow glow behind central bill during AI Council scene */}
      {isCompactCenter && (
        <motion.div
          animate={{ scale: [0.96, 1.04, 0.96], opacity: [0.45, 0.75, 0.45] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute h-[380px] w-[340px] rounded-3xl bg-[#FFD719]/25 blur-xl"
        />
      )}

      {/* Flying 3D Electricity Bill */}
      <motion.div
        initial={{
          x: -420,
          y: -180,
          scale: 0.35,
          rotateX: 48,
          rotateY: -55,
          rotateZ: -28,
          opacity: 0,
        }}
        animate={
          isCompactCenter
            ? {
                x: 0,
                y: [-5, 5, -5],
                scale: 0.96,
                rotateX: 4,
                rotateY: 0,
                rotateZ: 0,
                opacity: 1,
              }
            : isScanning
            ? {
                x: -140,
                y: -8,
                scale: 1.02,
                rotateX: 6,
                rotateY: -4,
                rotateZ: 0,
                opacity: 1,
              }
            : {
                x: 0,
                y: 0,
                scale: 1,
                rotateX: 0,
                rotateY: 0,
                rotateZ: 0,
                opacity: 1,
              }
        }
        transition={
          isCompactCenter
            ? {
                type: "spring",
                stiffness: 150,
                damping: 16,
                y: { duration: 3, repeat: Infinity, ease: "easeInOut" },
              }
            : {
                type: "spring",
                stiffness: 150,
                damping: 14,
                mass: 0.9,
              }
        }
        style={{ transformStyle: "preserve-3d" }}
        className={`relative z-10 w-[310px] overflow-hidden rounded-2xl border-[3px] border-[#111111] bg-[#F4F1E8] p-6 ${
          isCompactCenter
            ? "shadow-[12px_12px_0px_#111111,0_0_28px_rgba(255,215,25,0.45)]"
            : "shadow-[10px_10px_0px_#111111]"
        }`}
      >
        {/* Paper header */}
        <div className="mb-4 flex items-center justify-between border-b-2 border-[#111111] pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border-2 border-[#111111] bg-[#FFD719]">
              <Zap className="h-4 w-4 fill-[#111111] text-[#111111]" />
            </div>
            <span className="font-mono text-xs font-black tracking-wider text-[#111111] sm:text-sm">
              POWER BILL
            </span>
          </div>
          <span className="rounded border-2 border-[#111111] bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#111111]">
            PDF
          </span>
        </div>

        {/* Bill visual lines */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="h-2.5 w-20 rounded-sm bg-[#111111]/20" />
            <div className="font-mono text-xs font-bold text-[#111111]">
              01–30 NOV
            </div>
          </div>

          <div className="rounded-xl border-2 border-[#111111] bg-white p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold text-[#111111]/60">
                UNITS
              </span>
              <motion.span
                animate={
                  isCompactCenter
                    ? { scale: [1, 1.07, 1], color: ["#111111", "#3985F5", "#111111"] }
                    : {}
                }
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                className="font-mono text-sm font-black text-[#111111] sm:text-base"
              >
                1,420 kWh
              </motion.span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#111111]/10">
              <motion.div
                animate={isCompactCenter ? { width: ["60%", "85%", "60%"] } : {}}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                className="h-full w-3/4 bg-[#FFD719]"
              />
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div className="h-2.5 w-full rounded-sm bg-[#111111]/15" />
            <div className="h-2.5 w-4/5 rounded-sm bg-[#111111]/15" />
          </div>

          <div className="flex items-center justify-between border-t-2 border-dashed border-[#111111]/30 pt-3">
            <span className="font-mono text-xs font-bold text-[#111111]/70">
              TOTAL
            </span>
            <motion.span
              animate={
                isCompactCenter
                  ? { scale: [1, 1.08, 1], color: ["#111111", "#20C878", "#111111"] }
                  : {}
              }
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
              className="font-mono text-lg font-black text-[#111111] sm:text-xl"
            >
              ₹14,850
            </motion.span>
          </div>
        </div>

        {/* Occasional subtle scanning sweep during AI analysis */}
        {isCompactCenter && (
          <motion.div
            initial={{ top: "-10%" }}
            animate={{ top: ["-10%", "110%"] }}
            transition={{
              duration: 1.8,
              repeat: Infinity,
              repeatDelay: 1.2,
              ease: "easeInOut",
            }}
            className="pointer-events-none absolute left-0 right-0 h-8 bg-[#FFD719]/25 border-b-2 border-[#FFD719]"
          />
        )}

        {/* Green Verification Tick */}
        {isVerified && (
          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 16 }}
            className="absolute -right-4 -top-4 flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-[#111111] bg-[#20C878] shadow-[4px_4px_0px_#111111]"
          >
            <CheckCircle2 className="h-6 w-6 text-[#111111]" />
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

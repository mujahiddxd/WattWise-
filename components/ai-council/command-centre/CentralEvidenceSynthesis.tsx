"use client";

import { motion } from "framer-motion";
import { Check, AlertTriangle, ShieldCheck, Layers } from "lucide-react";

interface CentralEvidenceSynthesisProps {
  /** Timeline time in seconds (0 - 10, active 0 - 8s) */
  time: number;
}

const EVIDENCE_CHIPS = [
  { id: "rate", label: "TARIFF", match: true },
  { id: "days", label: "+4 DAYS", match: false },
  { id: "load", label: "PEAK kW", match: true },
];

export function CentralEvidenceSynthesis({ time }: CentralEvidenceSynthesisProps) {
  const isPulse = time >= 0.1 && time < 1.2;
  const isCollaborating = time >= 1 && time < 3;
  const isVerifying = time >= 3 && time < 5;
  const isVerified = time >= 5;

  return (
    <div className="relative z-20 flex items-center justify-center">
      {/* Phase 1: Quick Activation Energy Pulse (0-1s) */}
      {isPulse && (
        <motion.div
          initial={{ scale: 0.2, opacity: 0.9 }}
          animate={{ scale: 3.2, opacity: 0 }}
          transition={{ duration: 0.85, ease: "easeOut" }}
          className="pointer-events-none absolute h-40 w-40 rounded-full border-4 border-[#FFD719]"
        />
      )}

      {/* Phase 4: Satisfying Green Success Pulse (5-8s) */}
      {isVerified && (
        <motion.div
          initial={{ scale: 0.4, opacity: 0.95 }}
          animate={{ scale: 2.8, opacity: 0 }}
          transition={{ duration: 1.1, ease: "easeOut" }}
          className="pointer-events-none absolute h-48 w-48 rounded-full border-4 border-[#22C55E]"
        />
      )}

      {/* Orange Verification Ring during Phase 3 (3-5s) */}
      {isVerifying && (
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1, rotate: 360 }}
          transition={{
            scale: { duration: 0.25 },
            rotate: { duration: 2.5, repeat: Infinity, ease: "linear" },
          }}
          className="pointer-events-none absolute h-[285px] w-[285px] rounded-full border-4 border-dashed border-[#FB923C]"
        />
      )}

      {/* Large Rotating Green Verification Seal in Phase 4 (5-8s) */}
      {isVerified && (
        <motion.div
          initial={{ scale: 0, rotate: -90, opacity: 0 }}
          animate={{ scale: 1, rotate: 360, opacity: 1 }}
          transition={{
            scale: { type: "spring", stiffness: 220, damping: 16 },
            rotate: { duration: 10, repeat: Infinity, ease: "linear" },
          }}
          className="pointer-events-none absolute h-[310px] w-[310px] rounded-full border-4 border-dashed border-[#22C55E]"
        />
      )}

      {/* Central Evidence Synthesis Core */}
      <motion.div
        animate={
          isVerified
            ? {
                scale: 1.04,
                boxShadow: "8px 8px 0px #111111, 0 0 28px rgba(34,197,94,0.45)",
              }
            : {
                scale: 1,
                boxShadow: "8px 8px 0px #111111",
              }
        }
        transition={{ type: "spring", stiffness: 220, damping: 18 }}
        className={`relative flex h-[230px] w-[230px] flex-col items-center justify-center rounded-full border-[4px] border-[#111111] p-5 transition-colors duration-300 ${
          isVerified ? "bg-[#ECFDF5]" : "bg-white"
        }`}
      >
        {!isVerified ? (
          <>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#111111] bg-[#FFD719]">
              <Layers className="h-5 w-5 text-[#111111]" />
            </div>
            <span className="font-mono text-[10px] font-black tracking-widest text-[#111111]/70">
              {isVerifying
                ? "CROSS-CHECKING"
                : isCollaborating
                ? "SYNTHESIZING"
                : "INITIALIZING"}
            </span>

            {/* Evidence Fragments Converging & Checking */}
            <div className="mt-3 flex flex-col gap-1.5 w-full px-2">
              {EVIDENCE_CHIPS.map((chip, idx) => {
                const showBadge = isVerifying || isVerified;
                const isWarning = !chip.match && isVerifying && time < 4.5;
                return (
                  <motion.div
                    key={chip.id}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.4 + idx * 0.15 }}
                    className="flex items-center justify-between rounded-lg border-2 border-[#111111] bg-[#F4F1E8] px-2.5 py-1"
                  >
                    <span className="font-mono text-[10px] font-black text-[#111111]">
                      {chip.label}
                    </span>
                    {showBadge &&
                      (isWarning ? (
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#EF4444] text-white">
                          <AlertTriangle className="h-2.5 w-2.5" />
                        </span>
                      ) : (
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#22C55E] text-[#111111]">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      ))}
                  </motion.div>
                );
              })}
            </div>
          </>
        ) : (
          /* Phase 4: Prominent VERIFIED Result */
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 14 }}
            className="flex flex-col items-center text-center"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-[#111111] bg-[#22C55E] shadow-[4px_4px_0px_#111111]">
              <ShieldCheck className="h-9 w-9 text-[#111111]" />
            </div>
            <span className="mt-3 rounded-full border-[3px] border-[#111111] bg-[#FFD719] px-5 py-1 font-mono text-sm font-black tracking-widest text-[#111111] shadow-[3px_3px_0px_#111111]">
              VERIFIED
            </span>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

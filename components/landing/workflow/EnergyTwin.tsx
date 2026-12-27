"use client";

import { motion } from "framer-motion";
import { Building2, Zap } from "lucide-react";

interface EnergyTwinProps {
  /** Active during 9s - 12s (and turns green in 12s - 15s) */
  active: boolean;
  optimized: boolean;
}

const FLOORS = [
  { id: "F4", rooms: [1, 0, 1, 1] },
  { id: "F3", rooms: [1, 1, 0, 1] },
  { id: "F2", rooms: [0, 1, 1, 1] },
  { id: "F1", rooms: [1, 1, 1, 0] },
];

export function EnergyTwin({ active, optimized }: EnergyTwinProps) {
  if (!active) return null;

  return (
    <div
      className="relative z-20 flex flex-col items-center justify-center"
      style={{ perspective: 900 }}
    >
      {/* 3D Isometric Digital Twin Building */}
      <motion.div
        initial={{ scale: 0.5, rotateX: 35, rotateY: -25, opacity: 0 }}
        animate={{
          scale: 1,
          rotateX: 14,
          rotateY: optimized ? 0 : [-12, 12, -12],
          opacity: 1,
        }}
        transition={{
          scale: { type: "spring", stiffness: 170, damping: 16 },
          rotateY: optimized
            ? { duration: 0.6 }
            : { duration: 5, repeat: Infinity, ease: "easeInOut" },
          opacity: { duration: 0.35 },
        }}
        style={{ transformStyle: "preserve-3d" }}
        className={`relative w-[420px] rounded-2xl border-[3px] border-[#111111] p-7 shadow-[10px_10px_0px_#111111] transition-colors duration-500 ${
          optimized ? "bg-[#20C878]/20" : "bg-[#3985F5]/15"
        }`}
      >
        {/* Top Twin Header */}
        <div className="mb-4 flex items-center justify-between border-b-2 border-[#111111] pb-3">
          <div className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-md border-2 border-[#111111] ${
                optimized ? "bg-[#20C878]" : "bg-[#3985F5]"
              }`}
            >
              <Building2 className="h-4 w-4 text-[#111111]" />
            </div>
            <span className="font-mono text-sm font-black text-[#111111]">
              3D ENERGY TWIN
            </span>
          </div>
          <Zap className="h-5 w-5 fill-[#FFD719] text-[#111111]" />
        </div>

        {/* Floors & Animated Electricity Flow */}
        <div className="space-y-3">
          {FLOORS.map((floor, fIdx) => (
            <div key={floor.id} className="flex items-center gap-3">
              <span className="w-6 font-mono text-sm font-black text-[#111111]">
                {floor.id}
              </span>
              <div className="grid flex-1 grid-cols-4 gap-2.5">
                {floor.rooms.map((hot, rIdx) => {
                  const isHigh = hot === 1 && !optimized;
                  return (
                    <motion.div
                      key={rIdx}
                      animate={
                        isHigh
                          ? { opacity: [0.6, 1, 0.6] }
                          : { opacity: 1 }
                      }
                      transition={{
                        duration: 1.1,
                        repeat: Infinity,
                        delay: (fIdx + rIdx) * 0.12,
                      }}
                      className={`h-10 rounded-md border-2 border-[#111111] transition-colors duration-500 ${
                        optimized
                          ? "bg-[#20C878]"
                          : isHigh
                          ? "bg-[#FFD719]"
                          : "bg-[#3985F5]/40"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

"use client";

import { motion } from "framer-motion";

interface ExtractedDataParticlesProps {
  /** Active during OCR extraction (2s - 5s) */
  active: boolean;
}

const PARTICLES = [
  { id: "units", label: "1,420 kWh", tag: "UNITS", delay: 0.2, yOffset: -115 },
  { id: "amount", label: "₹14,850", tag: "AMOUNT", delay: 0.75, yOffset: 0 },
  { id: "dates", label: "01–30 NOV", tag: "CYCLE", delay: 1.3, yOffset: 115 },
];

export function ExtractedDataParticles({ active }: ExtractedDataParticlesProps) {
  if (!active) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-end pr-16">
      {/* Animated SVG connecting lines from shifted bill (x=570, y=290) to right structured nodes (x=820) */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1100 580"
        preserveAspectRatio="none"
      >
        {PARTICLES.map((p) => {
          const endY = 290 + p.yOffset;
          return (
            <motion.path
              key={p.id}
              d={`M 565 290 C 655 290, 705 ${endY}, 810 ${endY}`}
              fill="none"
              stroke="#FFD719"
              strokeWidth="4"
              strokeDasharray="10 8"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.7, delay: p.delay, ease: "easeOut" }}
            />
          );
        })}
      </svg>

      {/* Structured Data Nodes on the right */}
      <div className="relative z-10 flex flex-col gap-6">
        {PARTICLES.map((p) => (
          <motion.div
            key={p.id}
            initial={{ x: -160, scale: 0.4, opacity: 0, rotateY: 35 }}
            animate={{ x: 0, scale: 1, opacity: 1, rotateY: 0 }}
            transition={{
              type: "spring",
              stiffness: 190,
              damping: 16,
              delay: p.delay + 0.15,
            }}
            className="flex w-[210px] items-center gap-3.5 rounded-xl border-[3px] border-[#111111] bg-white px-5 py-3.5 shadow-[5px_5px_0px_#111111]"
          >
            <span className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-[#111111] bg-[#3985F5]" />
            <div>
              <div className="font-mono text-[10px] font-bold tracking-wider text-[#111111]/60">
                {p.tag}
              </div>
              <div className="font-mono text-lg font-black text-[#111111]">
                {p.label}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

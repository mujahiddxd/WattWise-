"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Sparkles } from "lucide-react";

interface SavingsRevealProps {
  /** Active during 12s - 15s */
  active: boolean;
}

const BARS = [
  { label: "BEFORE", from: 92, to: 92, color: "#FF4545" },
  { label: "AFTER", from: 92, to: 38, color: "#20C878" },
];

export function SavingsReveal({ active }: SavingsRevealProps) {
  const [savings, setSavings] = useState(0);

  useEffect(() => {
    if (!active) {
      setSavings(0);
      return;
    }
    const target = 4280;
    const duration = 1400;
    const start = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setSavings(Math.round(target * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  if (!active) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
      {/* Expanding Circular Energy Wave (contained within 580px stage height) */}
      <motion.div
        initial={{ scale: 0.2, opacity: 0.9 }}
        animate={{ scale: 2.3, opacity: 0 }}
        transition={{ duration: 1.6, ease: "easeOut" }}
        className="absolute h-52 w-52 rounded-full border-4 border-[#20C878]"
      />

      {/* Secondary Green Success Pulse */}
      <motion.div
        initial={{ scale: 0.3, opacity: 0.7 }}
        animate={{ scale: 1.9, opacity: 0 }}
        transition={{ duration: 1.3, delay: 0.15, ease: "easeOut" }}
        className="absolute h-52 w-52 rounded-full border-4 border-[#FFD719]"
      />

      {/* Green Particle Burst */}
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <motion.div
            key={deg}
            initial={{ x: 0, y: 0, scale: 1.2, opacity: 1 }}
            animate={{
              x: Math.cos(rad) * 230,
              y: Math.sin(rad) * 200,
              scale: 0,
              opacity: 0,
            }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            className="absolute h-3.5 w-3.5 rounded-full border-2 border-[#111111] bg-[#20C878]"
          />
        );
      })}

      {/* Central Large Savings Card */}
      <motion.div
        initial={{ scale: 0.75, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 16 }}
        className="relative flex w-[520px] flex-col items-center rounded-3xl border-[4px] border-[#111111] bg-[#F4F1E8] p-10 shadow-[12px_12px_0px_#111111]"
      >
        <div className="mb-3 flex items-center gap-2 rounded-full border-2 border-[#111111] bg-[#20C878] px-4 py-1.5 shadow-[3px_3px_0px_#111111]">
          <CheckCircle2 className="h-5 w-5 text-[#111111]" />
          <span className="font-mono text-sm font-black tracking-wider text-[#111111]">
            SAVINGS IDENTIFIED
          </span>
        </div>

        <div className="my-2 flex items-baseline gap-2 font-mono text-7xl font-black tracking-tight text-[#111111]">
          <span>₹{savings.toLocaleString("en-IN")}</span>
          <span className="text-2xl font-bold text-[#20C878]">/MO</span>
        </div>

        {/* Wider Before/After Consumption Bars: High -> Low */}
        <div className="mt-5 w-full space-y-3">
          {BARS.map((bar) => (
            <div key={bar.label} className="flex items-center gap-3">
              <span className="w-14 font-mono text-xs font-black text-[#111111]/70">
                {bar.label}
              </span>
              <div className="h-5 flex-1 overflow-hidden rounded-full border-2 border-[#111111] bg-white">
                <motion.div
                  initial={{ width: `${bar.from}%` }}
                  animate={{ width: `${bar.to}%` }}
                  transition={{ duration: 1.1, ease: "easeOut" }}
                  style={{ backgroundColor: bar.color }}
                  className="h-full"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center gap-2 font-mono text-sm font-black text-[#111111]/80">
          <Sparkles className="h-4 w-4 text-[#20C878]" />
          <span>28% WASTE ELIMINATED</span>
        </div>
      </motion.div>
    </div>
  );
}

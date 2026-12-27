"use client";

import { motion } from "framer-motion";

interface OCRScannerProps {
  /** Whether the red laser scanner is active (2s - 5s) */
  active: boolean;
}

export function OCRScanner({ active }: OCRScannerProps) {
  if (!active) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
      <motion.div
        initial={{ x: -140, y: -8 }}
        animate={{ x: -140, y: -8 }}
        className="relative h-[370px] w-[320px] overflow-hidden rounded-2xl"
      >
        {/* Bright Red Laser Beam */}
        <motion.div
          initial={{ top: "4%" }}
          animate={{ top: ["4%", "94%", "4%"] }}
          transition={{
            duration: 2.2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute left-0 right-0 flex flex-col items-center"
        >
          {/* Laser core */}
          <div className="h-1.5 w-full bg-[#FF4545] shadow-[0_0_18px_6px_#FF4545]" />
          {/* Laser scanlight trail */}
          <div className="h-14 w-full bg-[#FF4545]/25" />
        </motion.div>
      </motion.div>
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";

interface CollaborationNetworkProps {
  /** Timeline time in seconds (0 - 10, active 0 - 8s) */
  time: number;
  isPlaying: boolean;
}

interface CurveSpec {
  id: string;
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
  p3: [number, number];
  color: string;
  activeFrom: number;
  activeTo: number;
  svgPath: string;
}

const CURVES: CurveSpec[] = [
  // Forensics (210,140) -> Center Synthesis (435,260)
  {
    id: "forensics-hub",
    p0: [210, 140],
    p1: [315, 140],
    p2: [365, 235],
    p3: [435, 260],
    color: "#3B82F6",
    activeFrom: 1,
    activeTo: 8,
    svgPath: "M 210 140 C 315 140, 365 235, 435 260",
  },
  // Efficiency (210,440) -> Center Synthesis (435,320)
  {
    id: "efficiency-hub",
    p0: [210, 440],
    p1: [315, 440],
    p2: [365, 345],
    p3: [435, 320],
    color: "#22C55E",
    activeFrom: 1,
    activeTo: 8,
    svgPath: "M 210 440 C 315 440, 365 345, 435 320",
  },
  // Skeptic (890,140) -> Center Synthesis (665,260)
  {
    id: "skeptic-hub",
    p0: [890, 140],
    p1: [785, 140],
    p2: [735, 235],
    p3: [665, 260],
    color: "#FB923C",
    activeFrom: 1,
    activeTo: 8,
    svgPath: "M 890 140 C 785 140, 735 235, 665 260",
  },
  // Chief Auditor (890,440) -> Center Synthesis (665,320)
  {
    id: "auditor-hub",
    p0: [890, 440],
    p1: [785, 440],
    p2: [735, 345],
    p3: [665, 320],
    color: "#A855F7",
    activeFrom: 1,
    activeTo: 8,
    svgPath: "M 890 440 C 785 440, 735 345, 665 320",
  },
  // Agent-to-Agent exchange: Forensics -> Skeptic (top arc)
  {
    id: "forensics-skeptic",
    p0: [210, 140],
    p1: [420, 45],
    p2: [680, 45],
    p3: [890, 140],
    color: "#3B82F6",
    activeFrom: 1.2,
    activeTo: 5,
    svgPath: "M 210 140 C 420 45, 680 45, 890 140",
  },
  // Agent-to-Agent exchange: Efficiency -> Chief Auditor (bottom arc)
  {
    id: "efficiency-auditor",
    p0: [210, 440],
    p1: [420, 535],
    p2: [680, 535],
    p3: [890, 440],
    color: "#22C55E",
    activeFrom: 1.2,
    activeTo: 6.5,
    svgPath: "M 210 440 C 420 535, 680 535, 890 440",
  },
  // Skeptic -> Chief Auditor (right arc)
  {
    id: "skeptic-auditor",
    p0: [890, 140],
    p1: [985, 230],
    p2: [985, 350],
    p3: [890, 440],
    color: "#FB923C",
    activeFrom: 3.5,
    activeTo: 7.5,
    svgPath: "M 890 140 C 985 230, 985 350, 890 440",
  },
];

function cubicBezier(
  t: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number]
): [number, number] {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return [
    uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
    uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
  ];
}

export function CollaborationNetwork({ time, isPlaying }: CollaborationNetworkProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef(time);
  timeRef.current = time;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const particles = Array.from({ length: 140 }, (_, idx) => ({
      curveIdx: idx % CURVES.length,
      t: (idx / 140) % 1,
      speed: 0.011 + (idx % 5) * 0.002,
      radius: 2 + (idx % 3) * 0.9,
      jitter: ((idx % 5) - 2) * 1.4,
    }));

    let raf = 0;
    const render = () => {
      ctx.clearRect(0, 0, 1100, 580);
      const nowTime = timeRef.current;

      for (const p of particles) {
        const curve = CURVES[p.curveIdx];
        const isActive = nowTime >= curve.activeFrom && nowTime <= curve.activeTo;
        if (!isActive) continue;

        if (isPlaying) {
          p.t = (p.t + p.speed) % 1;
        }
        const [bx, by] = cubicBezier(p.t, curve.p0, curve.p1, curve.p2, curve.p3);
        const x = bx + p.jitter * Math.sin(p.t * Math.PI);
        const y = by + p.jitter * Math.cos(p.t * Math.PI);

        ctx.beginPath();
        ctx.arc(x, y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = curve.color;
        ctx.shadowColor = curve.color;
        ctx.shadowBlur = 8;
        ctx.fill();
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying]);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1100 580"
        preserveAspectRatio="none"
      >
        {CURVES.map((c) => {
          const isActive = time >= c.activeFrom && time <= c.activeTo;
          return (
            <g key={c.id}>
              <motion.path
                d={c.svgPath}
                fill="none"
                stroke="#111111"
                strokeWidth="5"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{
                  pathLength: isActive ? 1 : 0.25,
                  opacity: isActive ? 0.22 : 0.08,
                }}
                transition={{ duration: 0.3 }}
              />
              <motion.path
                d={c.svgPath}
                fill="none"
                stroke={c.color}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray="10 8"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{
                  pathLength: isActive ? 1 : 0,
                  opacity: isActive ? 1 : 0,
                  strokeDashoffset: [0, -36],
                }}
                transition={{
                  pathLength: { duration: 0.3 },
                  opacity: { duration: 0.2 },
                  strokeDashoffset: { duration: 0.75, repeat: Infinity, ease: "linear" },
                }}
              />
            </g>
          );
        })}
      </svg>

      <canvas
        ref={canvasRef}
        width={1100}
        height={580}
        className="absolute inset-0 h-full w-full"
      />
    </div>
  );
}

"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatInr } from "@/lib/calculations/format";
import {
  useWebGlSupport,
  WebGlErrorBoundary,
} from "@/components/digital-twin/shared/WebGlGuard";

const MeterScene = dynamic(() => import("./MeterScene"), {
  ssr: false,
  loading: () => <div className="h-full w-full" />,
});

type Props = {
  readingKwh: number;
  billDays: number;
  periodCost: number;
  usageCost: number;
};

function FlatMeter({ readingKwh }: { readingKwh: number }) {
  return (
    <div className="card-brutal mx-auto flex h-full w-4/5 flex-col items-center justify-center gap-6 bg-[#F4F1EA]">
      <div className="bg-[#0A0A0A] px-6 py-3 font-mono text-3xl font-bold text-white">
        {String(readingKwh).padStart(5, "0")} <span className="text-sm">kWh</span>
      </div>
      <div className="h-24 w-24 rounded-full border-4 border-[#0A0A0A] bg-[#C9CDD2]" />
    </div>
  );
}

export default function MeterHero({ readingKwh, billDays, periodCost, usageCost }: Props) {
  const [open, setOpen] = useState(false);
  const webgl = Boolean(useWebGlSupport());
  const [still, setStill] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const toggle = () => setOpen((v) => !v);
  const flatFallback = <FlatMeter readingKwh={readingKwh} />;

  return (
    <div className="space-y-4">
      <div
        className={`mx-auto aspect-square w-full max-w-lg ${webgl ? "cursor-pointer" : ""}`}
        role="img"
        aria-label={`Electricity meter reading ${readingKwh} kilowatt hours`}
      >
        {webgl ? (
          <div key="meter-3d" className="h-full w-full">
            <WebGlErrorBoundary fallback={flatFallback}>
              <MeterScene readingKwh={readingKwh} open={open} still={still} onToggle={toggle} />
            </WebGlErrorBoundary>
          </div>
        ) : (
          <div key="meter-flat" className="h-full w-full">
            {flatFallback}
          </div>
        )}
      </div>

      <div className="text-center">
        <button onClick={toggle} aria-expanded={open} className="btn-volt px-6 py-3 text-sm">
          {open ? "Close meter" : "Open the meter"}
        </button>
      </div>

      {open && (
        <div className="grid grid-cols-2 gap-3">
          <div className="meter-block border-2 border-[#0A0A0A] bg-white p-3">
            <p className="text-2xl font-bold">{formatInr(periodCost)}</p>
            <p className="text-sm">{billDays}-day billing period</p>
            <p className="mt-2 text-sm font-bold">Explained</p>
          </div>
          <div className="meter-block border-2 border-[#0A0A0A] bg-[#FF4D4D] p-3">
            <p className="text-2xl font-bold">{formatInr(usageCost)}</p>
            <p className="text-sm">Higher daily usage</p>
            <Link href="/dashboard" className="mt-2 inline-block text-sm font-bold underline">
              Needs checking: investigate
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

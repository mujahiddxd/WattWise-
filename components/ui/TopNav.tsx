"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Zap, Check } from "lucide-react";
import { useInvestigationStore } from "@/store/investigationStore";

interface StepItem {
  num: number;
  label: string;
  href: string;
  available: boolean;
}

const STEPS: StepItem[] = [
  { num: 1, label: "1. OVERVIEW", href: "/dashboard", available: true },
  { num: 2, label: "2. INVESTIGATION", href: "/investigation", available: true },
  { num: 3, label: "3. DIGITAL TWIN", href: "/digital-twin", available: true },
  { num: 4, label: "4. SAVINGS LAB", href: "/savings", available: true },
  { num: 5, label: "5. REPORT", href: "/report", available: true },
];

export function TopNav() {
  const pathname = usePathname();
  const dataSourceMode = useInvestigationStore((s) => s.dataSourceMode);
  const uploadedFileName = useInvestigationStore((s) => s.uploadedFileName);

  const activeIdx = STEPS.findIndex((s) => pathname.startsWith(s.href));

  return (
    <header className="sticky top-0 z-40 border-b-[3px] border-[#0A0A0A] bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center border-2 border-[#0A0A0A] bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A]">
            <Zap className="h-5 w-5 fill-[#0A0A0A] text-[#0A0A0A]" />
          </span>
          <span className="font-display text-xl font-bold uppercase tracking-tight text-[#0A0A0A]">
            WATTWISE
          </span>
        </Link>

        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Investigation steps">
          {STEPS.map((step, idx) => {
            const isActive = pathname.startsWith(step.href);
            const isCompleted = activeIdx > idx;

            if (!step.available) {
              return (
                <span
                  key={step.href}
                  title="Built in next stage"
                  className="inline-flex cursor-not-allowed items-center gap-1 border-2 border-[#0A0A0A]/40 bg-[#F4F1EA] px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-tight text-[#404040]/70"
                >
                  {step.label}
                </span>
              );
            }

            return (
              <Link
                key={step.href}
                href={step.href}
                className={`inline-flex items-center gap-1.5 border-2 border-[#0A0A0A] px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-tight transition-all ${
                  isActive
                    ? "bg-[#FACC15] text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A]"
                    : "bg-white text-[#0A0A0A] hover:bg-[#F4F1EA]"
                }`}
              >
                {isCompleted && (
                  <span className="inline-flex h-3.5 w-3.5 items-center justify-center border border-[#0A0A0A] bg-[#22C55E]">
                    <Check className="h-2.5 w-2.5 text-[#0A0A0A]" />
                  </span>
                )}
                {step.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {dataSourceMode === "uploaded_csv" ? (
            <span className="inline-flex items-center border-2 border-[#0A0A0A] bg-[#3B82F6] px-2 py-0.5 font-mono text-xs font-bold text-white">
              CSV: {uploadedFileName ?? "UPLOADED"}
            </span>
          ) : (
            <span className="synthetic-stamp">SYNTHETIC DEMO DATA</span>
          )}
        </div>
      </div>
    </header>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Zap, Check } from "lucide-react";
import { useInvestigationStore } from "@/store/investigationStore";
import { useSimulationStore } from "@/store/simulationStore";
import { useLanguageStore } from "@/store/languageStore";
import { APP_STRINGS } from "@/lib/i18n/strings";
import { LanguageToggle } from "./LanguageToggle";

interface StepItem {
  label: string;
  href: string;
}

const ALL_STEPS: StepItem[] = [
  { label: "OVERVIEW", href: "/dashboard" },
  { label: "INVESTIGATION", href: "/investigation" },
  { label: "DIGITAL TWIN", href: "/digital-twin" },
  { label: "SAVINGS LAB", href: "/savings" },
  { label: "REPORT", href: "/report" },
];

export function TopNav() {
  const pathname = usePathname();
  const dataSourceMode = useInvestigationStore((s) => s.dataSourceMode);
  const uploadedFileName = useInvestigationStore((s) => s.uploadedFileName);
  const customBuilding = useSimulationStore((s) => s.customBuilding);
  const lang = useLanguageStore((s) => s.lang);
  const t = APP_STRINGS[lang].nav;

  const showDigitalTwin = dataSourceMode === "hotel_demo" || customBuilding !== null;
  const visibleSteps = ALL_STEPS.filter(
    (s) => s.href !== "/digital-twin" || showDigitalTwin
  );

  const activeIdx = visibleSteps.findIndex((s) => pathname.startsWith(s.href));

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
          {visibleSteps.map((step, idx) => {
            const isActive = pathname.startsWith(step.href);
            const isCompleted = activeIdx > idx;

            return (
              <Link
                key={step.href}
                href={step.href}
                className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#0A0A0A] px-3 py-1 font-display text-[11px] font-bold uppercase tracking-tight transition-all ${
                  isActive
                    ? "bg-[#FACC15] text-[#0A0A0A] shadow-[2px_3px_0px_#0A0A0A]"
                    : "bg-white text-[#0A0A0A] hover:-translate-y-0.5 hover:bg-[#F4F1EA] hover:shadow-[2px_3px_0px_#0A0A0A]"
                }`}
              >
                {isCompleted && (
                  <span className="inline-flex h-3.5 w-3.5 items-center justify-center border border-[#0A0A0A] bg-[#22C55E]">
                    <Check className="h-2.5 w-2.5 text-[#0A0A0A]" />
                  </span>
                )}
                {idx + 1}. {t.steps[step.href] ?? step.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageToggle compact />
          {dataSourceMode === "uploaded_csv" ? (
            <span className="inline-flex items-center border-2 border-[#0A0A0A] bg-[#3B82F6] px-2 py-0.5 font-mono text-xs font-bold text-white">
              {t.csvPrefix}: {uploadedFileName ?? "UPLOADED"}
            </span>
          ) : (
            <span className="synthetic-stamp">{t.syntheticStamp}</span>
          )}
        </div>
      </div>
    </header>
  );
}

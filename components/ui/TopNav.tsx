"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Zap,
  Check,
  LayoutDashboard,
  Search,
  Building2,
  Lightbulb,
  FileText,
} from "lucide-react";
import { useInvestigationStore } from "@/store/investigationStore";
import { useSimulationStore } from "@/store/simulationStore";
import { LANGUAGE_OPTIONS, UI_COPY } from "@/lib/i18n/translations";

interface StepItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
}

const ALL_STEPS: StepItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Investigate", href: "/investigation", icon: Search },
  { label: "3D Twin", href: "/digital-twin", icon: Building2 },
  { label: "Savings", href: "/savings", icon: Lightbulb },
  { label: "Report", href: "/report", icon: FileText },
];

export function TopNav() {
  const pathname = usePathname();
  const dataSourceMode = useInvestigationStore((s) => s.dataSourceMode);
  const uploadedFileName = useInvestigationStore((s) => s.uploadedFileName);
  const language = useInvestigationStore((s) => s.language);
  const setLanguage = useInvestigationStore((s) => s.setLanguage);
  const customBuilding = useSimulationStore((s) => s.customBuilding);
  const copy = UI_COPY[language];

  const ALL_STEPS_LOCALIZED: StepItem[] = [
    { label: copy.navOverview, href: "/dashboard", icon: LayoutDashboard },
    { label: copy.navInvestigate, href: "/investigation", icon: Search },
    { label: copy.navTwin, href: "/digital-twin", icon: Building2 },
    { label: copy.navSavings, href: "/savings", icon: Lightbulb },
    { label: copy.navReport, href: "/report", icon: FileText },
  ];

  const showDigitalTwin = dataSourceMode === "hotel_demo" || customBuilding !== null;
  const visibleSteps = ALL_STEPS_LOCALIZED.filter(
    (s) => s.href !== "/digital-twin" || showDigitalTwin
  );

  const activeIdx = visibleSteps.findIndex((s) => pathname.startsWith(s.href));

  return (
    <>
      {/* Minimal Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b-[3px] border-[#0A0A0A] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#0A0A0A] bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A]">
              <Zap className="h-5 w-5 fill-[#0A0A0A] text-[#0A0A0A]" />
            </span>
            <span className="font-display text-xl font-bold uppercase tracking-tight text-[#0A0A0A]">
              WATTWISE
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="relative grid grid-cols-4 rounded-full border-2 border-[#0A0A0A] bg-[#F4F1EA] p-0.5 font-mono text-xs font-bold"
              role="group"
              aria-label="Language selector"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc((100%-4px)/4)] rounded-full bg-[#0A0A0A] transition-transform duration-200 ease-out"
                style={{
                  transform: `translateX(${
                    Math.max(
                      0,
                      LANGUAGE_OPTIONS.findIndex((o) => o.code === language)
                    ) * 100
                  }%)`,
                }}
              />
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLanguage(opt.code)}
                  title={opt.label}
                  className={`relative z-10 w-[68px] rounded-full py-1 text-center transition-colors duration-200 ${
                    language === opt.code
                      ? "text-[#FACC15]"
                      : "text-[#404040] hover:text-[#0A0A0A]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {dataSourceMode === "uploaded_csv" ? (
              <span className="inline-flex items-center rounded-full border-2 border-[#0A0A0A] bg-[#3B82F6] px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                CSV: {uploadedFileName ?? "UPLOADED"}
              </span>
            ) : (
              <span className="synthetic-stamp rounded-full">SYNTHETIC DEMO DATA</span>
            )}
          </div>
        </div>
      </header>

      {/* Floating Bottom Navigation Dock */}
      <nav
        aria-label="Investigation steps"
        className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 max-w-[95vw]"
      >
        <div className="flex items-center gap-1 overflow-x-auto rounded-full border-[3px] border-[#0A0A0A] bg-white/95 px-2 py-1.5 shadow-[5px_5px_0px_#0A0A0A] backdrop-blur">
          {visibleSteps.map((step, idx) => {
            const Icon = step.icon;
            const isActive = pathname.startsWith(step.href);
            const isCompleted = activeIdx > idx;

            return (
              <Link
                key={step.href}
                href={step.href}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-display text-xs font-bold uppercase tracking-tight transition-all ${
                  isActive
                    ? "border-2 border-[#0A0A0A] bg-[#FACC15] text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A]"
                    : "border-2 border-transparent text-[#404040] hover:bg-[#F4F1EA] hover:text-[#0A0A0A]"
                }`}
              >
                {isCompleted ? (
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#0A0A0A] bg-[#22C55E]">
                    <Check className="h-2.5 w-2.5 text-[#0A0A0A]" />
                  </span>
                ) : (
                  <Icon className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">{step.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

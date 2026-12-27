"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Presentation, ChevronLeft, ChevronRight, RotateCcw, X } from "lucide-react";
import { useInvestigationStore } from "@/store/investigationStore";
import { useSimulationStore } from "@/store/simulationStore";
import { useLanguageStore } from "@/store/languageStore";
import { APP_STRINGS } from "@/lib/i18n/strings";

const DEMO_ROUTES = [
  { key: "1", label: "Overview", href: "/dashboard" },
  { key: "2", label: "Investigation", href: "/investigation" },
  { key: "3", label: "Digital Twin", href: "/digital-twin" },
  { key: "4", label: "Savings Lab", href: "/savings" },
  { key: "5", label: "Report", href: "/report" },
];

/**
 * Floating Neubrutalist Presenter Mode Bar (DESIGN.md Section 5G).
 * Provides 7-minute pitch navigation shortcuts [1]–[5], [PREV], [NEXT], [RESET].
 */
export function PresenterModeBar() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const resetToHotelDemo = useInvestigationStore((s) => s.resetToHotelDemo);
  const resetSimulation = useSimulationStore((s) => s.resetSimulation);
  const lang = useLanguageStore((s) => s.lang);
  const t = APP_STRINGS[lang].presenter;

  const currentIdx = DEMO_ROUTES.findIndex((r) => pathname.startsWith(r.href));

  const goTo = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(DEMO_ROUTES.length - 1, idx));
      router.push(DEMO_ROUTES[clamped].href);
    },
    [router]
  );

  const handleReset = () => {
    resetToHotelDemo();
    resetSimulation();
    router.push("/dashboard");
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (["1", "2", "3", "4", "5"].includes(e.key)) {
        goTo(Number(e.key) - 1);
      } else if (e.key === "ArrowRight") {
        goTo(currentIdx >= 0 ? currentIdx + 1 : 0);
      } else if (e.key === "ArrowLeft") {
        goTo(currentIdx > 0 ? currentIdx - 1 : 0);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, currentIdx, goTo]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="no-print fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 border-2 border-[#0A0A0A] bg-[#0A0A0A] px-3 py-2 font-mono text-[11px] font-bold uppercase text-[#FACC15] shadow-[4px_4px_0px_#FACC15] hover:translate-x-[1px] hover:translate-y-[1px]"
      >
        <Presentation className="h-3.5 w-3.5" />
        {t.button}
      </button>
    );
  }

  return (
    <div className="no-print fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 flex-wrap items-center gap-2 border-2 border-[#0A0A0A] bg-[#0A0A0A] px-3 py-2 text-white shadow-[4px_4px_0px_#FACC15]">
      <div className="flex items-center gap-1">
        {DEMO_ROUTES.map((r, idx) => {
          const active = idx === currentIdx;
          return (
            <button
              key={r.href}
              type="button"
              onClick={() => goTo(idx)}
              className={`inline-flex items-center gap-1 border border-[#FACC15] px-2 py-1 font-mono text-[10px] font-bold uppercase ${
                active
                  ? "bg-[#FACC15] text-[#0A0A0A]"
                  : "bg-[#0A0A0A] text-white hover:bg-white/10"
              }`}
              title={`Shortcut [${r.key}] ${r.label}`}
            >
              <span className="text-[#FACC15] font-bold" style={active ? { color: "#0A0A0A" } : undefined}>
                [{r.key}]
              </span>
              <span className="hidden sm:inline">{t.labels[r.href] ?? r.label}</span>
            </button>
          );
        })}
      </div>

      <div className="h-5 w-[1px] bg-white/30" />

      <button
        type="button"
        onClick={() => goTo(currentIdx > 0 ? currentIdx - 1 : 0)}
        className="inline-flex items-center gap-0.5 border border-white/50 px-2 py-1 font-mono text-[10px] font-bold uppercase hover:bg-white/10"
      >
        <ChevronLeft className="h-3 w-3" />
        {t.prev}
      </button>
      <button
        type="button"
        onClick={() => goTo(currentIdx >= 0 ? currentIdx + 1 : 0)}
        className="inline-flex items-center gap-0.5 border border-[#FACC15] bg-[#FACC15] px-2 py-1 font-mono text-[10px] font-bold uppercase text-[#0A0A0A]"
      >
        {t.next}
        <ChevronRight className="h-3 w-3" />
      </button>
      <button
        type="button"
        onClick={handleReset}
        className="inline-flex items-center gap-1 border border-[#FF4D4D] bg-[#FF4D4D] px-2 py-1 font-mono text-[10px] font-bold uppercase text-[#0A0A0A]"
      >
        <RotateCcw className="h-3 w-3" />
        {t.reset}
      </button>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="p-1 text-white/70 hover:text-white"
        aria-label="Hide Presenter Mode"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

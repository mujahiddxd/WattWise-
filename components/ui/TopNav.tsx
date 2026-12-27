"use client";

import { useEffect } from "react";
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
  ArrowRight,
} from "lucide-react";
import { useInvestigationStore } from "@/store/investigationStore";
import { useSimulationStore } from "@/store/simulationStore";
import { LANGUAGE_OPTIONS, UI_COPY } from "@/lib/i18n/translations";
import { useLanguageStore } from "@/store/languageStore";
import { formatInr } from "@/lib/calculations/format";
import { PROPERTY_TYPE_OPTIONS } from "@/lib/ai/questionnaire-schema";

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
  const normalizedBills = useInvestigationStore((s) => s.normalizedBills);
  const attribution = useInvestigationStore((s) => s.attribution);
  const questionnaireAnswers = useInvestigationStore((s) => s.questionnaireAnswers);
  const appliedActionIds = useInvestigationStore((s) => s.appliedActionIds);
  const customBuilding = useSimulationStore((s) => s.customBuilding);
  const copy = UI_COPY[language];
  const hi = language === "hi";

  useEffect(() => {
    if (useLanguageStore.getState().lang !== language) {
      useLanguageStore.getState().setLang(language);
    }
  }, [language]);

  const latestBill = normalizedBills[normalizedBills.length - 1];
  let stageHandoffInfo: string | null = null;
  if (pathname.startsWith("/investigation") && attribution) {
    stageHandoffInfo =
      language === "hi"
        ? `सारांश → जांच: ${attribution.previousBillLabel} (${formatInr(attribution.previousBillInr)}) → ${attribution.currentBillLabel} (${formatInr(attribution.currentBillInr)}) · ${attribution.totalBillDifferenceInr >= 0 ? "+" : ""}${formatInr(attribution.totalBillDifferenceInr)}`
        : language === "mr"
          ? `सारांश → तपासणी: ${attribution.previousBillLabel} (${formatInr(attribution.previousBillInr)}) → ${attribution.currentBillLabel} (${formatInr(attribution.currentBillInr)}) · ${attribution.totalBillDifferenceInr >= 0 ? "+" : ""}${formatInr(attribution.totalBillDifferenceInr)}`
          : language === "ta"
            ? `சுருக்கம் → ஆய்வு: ${attribution.previousBillLabel} (${formatInr(attribution.previousBillInr)}) → ${attribution.currentBillLabel} (${formatInr(attribution.currentBillInr)}) · ${attribution.totalBillDifferenceInr >= 0 ? "+" : ""}${formatInr(attribution.totalBillDifferenceInr)}`
            : `Overview → Investigate: ${attribution.previousBillLabel} (${formatInr(attribution.previousBillInr)}) → ${attribution.currentBillLabel} (${formatInr(attribution.currentBillInr)}) · ${attribution.totalBillDifferenceInr >= 0 ? "+" : ""}${formatInr(attribution.totalBillDifferenceInr)}`;
  } else if (pathname.startsWith("/digital-twin")) {
    if (questionnaireAnswers && !questionnaireAnswers.skipped) {
      const prop =
        PROPERTY_TYPE_OPTIONS.find((p) => p.value === questionnaireAnswers.propertyType)?.label ??
        (language === "hi" ? "भवन" : language === "mr" ? "इमारत" : language === "ta" ? "கட்டிடம்" : "Building");
      const acPart =
        questionnaireAnswers.acCount !== undefined ? ` · ${questionnaireAnswers.acCount} AC` : "";
      stageHandoffInfo =
        language === "hi"
          ? `जांच → 3D मॉडल: ${prop}${acPart}${questionnaireAnswers.situationDescription ? ` · "${questionnaireAnswers.situationDescription}"` : ""}`
          : language === "mr"
            ? `तपासणी → 3D मॉडेल: ${prop}${acPart}${questionnaireAnswers.situationDescription ? ` · "${questionnaireAnswers.situationDescription}"` : ""}`
            : language === "ta"
              ? `ஆய்வு → 3D மாதிரி: ${prop}${acPart}${questionnaireAnswers.situationDescription ? ` · "${questionnaireAnswers.situationDescription}"` : ""}`
              : `Investigate → 3D: ${prop}${acPart}${questionnaireAnswers.situationDescription ? ` · "${questionnaireAnswers.situationDescription}"` : ""}`;
    } else if (latestBill) {
      stageHandoffInfo =
        language === "hi"
          ? `सारांश → 3D मॉडल: ${latestBill.billLabel} (${latestBill.dailyKwh} kWh/दिन)`
          : language === "mr"
            ? `सारांश → 3D मॉडेल: ${latestBill.billLabel} (${latestBill.dailyKwh} kWh/दिवस)`
            : language === "ta"
              ? `சுருக்கம் → 3D மாதிரி: ${latestBill.billLabel} (${latestBill.dailyKwh} kWh/நாள்)`
              : `Overview → 3D: ${latestBill.billLabel} (${latestBill.dailyKwh} kWh/day)`;
    }
  } else if (pathname.startsWith("/savings") && latestBill) {
    stageHandoffInfo =
      language === "hi"
        ? `जांच और 3D → बचत: ${latestBill.billLabel} (${formatInr(latestBill.totalBillInr)}) · ${appliedActionIds.length} उपाय चुने गए`
        : language === "mr"
          ? `तपासणी व 3D → बचत: ${latestBill.billLabel} (${formatInr(latestBill.totalBillInr)}) · ${appliedActionIds.length} उपाय निवडले`
          : language === "ta"
            ? `ஆய்வு & 3D → சேமிப்பு: ${latestBill.billLabel} (${formatInr(latestBill.totalBillInr)}) · ${appliedActionIds.length} தேர்வு`
            : `Investigate & 3D → Savings: ${latestBill.billLabel} (${formatInr(latestBill.totalBillInr)}) · ${appliedActionIds.length} action(s) selected`;
  } else if (pathname.startsWith("/report") && normalizedBills.length > 0) {
    stageHandoffInfo =
      language === "hi"
        ? `सभी चरण → रिपोर्ट: ${normalizedBills.length} बिल अवधि · ${appliedActionIds.length} उपाय शामिल`
        : language === "mr"
          ? `सर्व टप्पे → अहवाल: ${normalizedBills.length} बिल कालावधी · ${appliedActionIds.length} उपाय समाविष्ट`
          : language === "ta"
            ? `அனைத்து படிகள் → அறிக்கை: ${normalizedBills.length} பில் காலம் · ${appliedActionIds.length} சேர்க்கப்பட்டது`
            : `All Stages → Report: ${normalizedBills.length} billing period(s) · ${appliedActionIds.length} action(s) included`;
  }

  const showDigitalTwin = dataSourceMode === "hotel_demo" || customBuilding !== null;
  const ALL_STEPS_LOCALIZED: StepItem[] = [
    { label: copy.navOverview, href: "/dashboard", icon: LayoutDashboard },
    { label: copy.navInvestigate, href: "/investigation", icon: Search },
    {
      label: showDigitalTwin
        ? copy.navTwin
        : language === "hi"
          ? "3D सिम्युलेटर"
          : language === "mr"
            ? "3D सिम्युलेटर"
            : language === "ta"
              ? "3D சிமுலேட்டர்"
              : "3D Simulator",
      href: "/digital-twin",
      icon: Building2,
    },
    { label: copy.navSavings, href: "/savings", icon: Lightbulb },
    { label: copy.navReport, href: "/report", icon: FileText },
  ];

  const visibleSteps = ALL_STEPS_LOCALIZED;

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
                  onClick={() => {
                    setLanguage(opt.code);
                    useLanguageStore.getState().setLang(opt.code);
                  }}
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
                CSV: {uploadedFileName ?? (hi ? "अपलोड किया गया" : language === "mr" ? "अपलोड केलेले" : language === "ta" ? "பதிவேற்றியது" : "UPLOADED")}
              </span>
            ) : (
              <span className="synthetic-stamp rounded-full">
                {hi
                  ? "सिंथेटिक डेमो डेटा"
                  : language === "mr"
                    ? "सिंथेटिक डेमो डेटा"
                    : language === "ta"
                      ? "மாதிரி தரவு (செயற்கை)"
                      : "SYNTHETIC DEMO DATA"}
              </span>
            )}
          </div>
        </div>

        {stageHandoffInfo && (
          <div className="border-t border-[#0A0A0A]/15 bg-[#F4F1EA] px-4 py-1.5 md:px-6">
            <div className="mx-auto flex max-w-7xl items-center gap-2 font-mono text-[11px] text-[#404040]">
              <ArrowRight className="h-3 w-3 shrink-0 text-[#0A0A0A]" />
              <span className="truncate">{stageHandoffInfo}</span>
            </div>
          </div>
        )}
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

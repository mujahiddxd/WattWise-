"use client";

import { useState } from "react";
import { ArrowRight, SkipForward, UserCheck } from "lucide-react";
import type { ApplianceRecord, ApplianceType, QuestionnaireAnswers } from "@/types";

interface ContextualQuestionnaireProps {
  appliances: ApplianceRecord[];
  initialAnswers?: QuestionnaireAnswers | null;
  isInvestigating: boolean;
  onStartInvestigation: (answers: QuestionnaireAnswers) => void;
}

const Q1_OPTIONS: Array<{
  value: QuestionnaireAnswers["didAnythingChange"];
  label: string;
  desc: string;
}> = [
  { value: "increased_occupancy", label: "Increased occupancy", desc: "More guests or filled rooms" },
  { value: "longer_operating_hours", label: "Longer operating hours", desc: "Extended kitchen, lobby, or corridor hours" },
  { value: "increased_appliance_usage", label: "Increased appliance usage", desc: "Specific equipment ran longer" },
  { value: "new_appliances", label: "New appliances", desc: "Added new equipment this period" },
  { value: "nothing_changed", label: "Nothing changed", desc: "No known operational change" },
  { value: "not_sure", label: "Not sure", desc: "Let the meter evidence guide the audit" },
];

const TYPE_META: Record<ApplianceType, string> = {
  ac: "Air Conditioners",
  fan: "Ceiling Fans",
  led: "LED Lights",
  tv: "Televisions",
  water_heater: "Water Heaters",
  refrigerator: "Refrigerators",
};

export function ContextualQuestionnaire({
  appliances,
  initialAnswers,
  isInvestigating,
  onStartInvestigation,
}: ContextualQuestionnaireProps) {
  const [change, setChange] = useState<QuestionnaireAnswers["didAnythingChange"]>(
    initialAnswers?.didAnythingChange && initialAnswers.didAnythingChange !== "skipped"
      ? initialAnswers.didAnythingChange
      : "not_sure"
  );
  const [selectedType, setSelectedType] = useState<ApplianceType>(
    initialAnswers?.selectedApplianceType ?? "ac"
  );
  const [prevHours, setPrevHours] = useState<number>(initialAnswers?.previousDailyHours ?? 4);
  const [currHours, setCurrHours] = useState<number>(initialAnswers?.currentDailyHours ?? 8);

  // Build appliance group counts directly from live inventory
  const counts = appliances.reduce<Record<string, number>>((acc, a) => {
    acc[a.type] = (acc[a.type] ?? 0) + 1;
    return acc;
  }, {});
  const availableTypes = (Object.keys(TYPE_META) as ApplianceType[]).filter(
    (t) => (counts[t] ?? 0) > 0
  );

  const showApplianceFollowup = change === "increased_appliance_usage";

  const handleSubmit = () => {
    const payload: QuestionnaireAnswers = {
      didAnythingChange: change,
      ...(showApplianceFollowup
        ? {
            selectedApplianceType: selectedType,
            previousDailyHours: prevHours,
            currentDailyHours: currHours,
          }
        : {}),
    };
    onStartInvestigation(payload);
  };

  const handleSkip = () => {
    onStartInvestigation({ didAnythingChange: "skipped" });
  };

  return (
    <section className="card-brutal-hero overflow-hidden bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-[#0A0A0A]" />
          <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
            Contextual Questionnaire (Max 3 Quick Questions)
          </h2>
        </div>
        <span className="border-2 border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[11px] font-bold uppercase">
          User Reported ≠ Meter Evidence
        </span>
      </div>

      <div className="space-y-6 p-5">
        {/* Question 1 */}
        <div className="space-y-2.5">
          <p className="font-display text-sm font-bold uppercase tracking-tight">
            Q1. Did anything change this month?
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {Q1_OPTIONS.map((opt) => {
              const active = change === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setChange(opt.value)}
                  className={`border-2 border-[#0A0A0A] p-3 text-left transition-all ${
                    active
                      ? "bg-[#FACC15] shadow-[3px_3px_0px_#0A0A0A]"
                      : "bg-[#F4F1EA] hover:bg-white"
                  }`}
                >
                  <p className="font-display text-xs font-bold uppercase">{opt.label}</p>
                  <p className="mt-0.5 text-[11px] text-[#404040]">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Question 2 (Conditional) */}
        {showApplianceFollowup && availableTypes.length > 0 && (
          <div className="space-y-2.5 border-t-2 border-dashed border-[#0A0A0A]/40 pt-5">
            <p className="font-display text-sm font-bold uppercase tracking-tight">
              Q2. Which appliance was used more frequently?
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {availableTypes.map((type) => {
                const active = selectedType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSelectedType(type)}
                    className={`border-2 border-[#0A0A0A] p-2.5 text-center transition-all ${
                      active
                        ? "bg-[#3B82F6] text-white shadow-[3px_3px_0px_#0A0A0A]"
                        : "bg-white text-[#0A0A0A] hover:bg-[#F4F1EA]"
                    }`}
                  >
                    <p className="font-display text-xs font-bold uppercase">{TYPE_META[type]}</p>
                    <p
                      className={`mt-0.5 font-mono text-[10px] ${
                        active ? "text-white/90" : "text-[#404040]"
                      }`}
                    >
                      {counts[type]} units
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Question 3 (Conditional) */}
        {showApplianceFollowup && (
          <div className="space-y-3 border-t-2 border-dashed border-[#0A0A0A]/40 pt-5">
            <p className="font-display text-sm font-bold uppercase tracking-tight">
              Q3. How much did its daily usage change? ({TYPE_META[selectedType]})
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3">
                <div className="flex items-center justify-between font-mono text-xs font-bold">
                  <span>PREVIOUS HRS / DAY</span>
                  <span className="border border-[#0A0A0A] bg-white px-2 py-0.5">{prevHours} hrs</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={0.5}
                  value={prevHours}
                  onChange={(e) => setPrevHours(Number(e.target.value))}
                  className="mt-3 w-full accent-[#22C55E]"
                />
              </div>
              <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3">
                <div className="flex items-center justify-between font-mono text-xs font-bold">
                  <span>CURRENT HRS / DAY</span>
                  <span className="border border-[#0A0A0A] bg-[#FACC15] px-2 py-0.5">{currHours} hrs</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={0.5}
                  value={currHours}
                  onChange={(e) => setCurrHours(Number(e.target.value))}
                  className="mt-3 w-full accent-[#3B82F6]"
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#0A0A0A] pt-4">
          <button
            type="button"
            disabled={isInvestigating}
            onClick={handleSkip}
            className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase disabled:opacity-50"
          >
            <SkipForward className="h-3.5 w-3.5" />
            Skip & Run Council
          </button>

          <button
            type="button"
            disabled={isInvestigating}
            onClick={handleSubmit}
            className="btn-volt inline-flex items-center gap-2 px-6 py-3 text-sm disabled:opacity-50"
          >
            {isInvestigating ? "Running 4-Member Council..." : "Start AI Investigation"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

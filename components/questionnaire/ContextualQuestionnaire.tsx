"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  SkipForward,
  UserCheck,
} from "lucide-react";
import {
  AC_SETPOINT_OPTIONS,
  MAINTENANCE_STATUS_OPTIONS,
  PERIOD_CHANGE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  QuestionnaireAnswersSchema,
  buildSkippedQuestionnaireAnswers,
} from "@/lib/ai/questionnaire-schema";
import type {
  AcSetpointRange,
  ApplianceRecord,
  ApplianceType,
  MaintenanceStatus,
  PeriodChangeOption,
  PropertyType,
  QuestionnaireAnswers,
} from "@/types";

interface ContextualQuestionnaireProps {
  appliances: ApplianceRecord[];
  initialAnswers?: QuestionnaireAnswers | null;
  isInvestigating: boolean;
  onStartInvestigation: (answers: QuestionnaireAnswers) => void;
}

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
  const counts = useMemo(
    () =>
      appliances.reduce<Record<string, number>>((acc, a) => {
        acc[a.type] = (acc[a.type] ?? 0) + 1;
        return acc;
      }, {}),
    [appliances]
  );

  const availableTypes = useMemo(
    () =>
      (Object.keys(TYPE_META) as ApplianceType[]).filter(
        (t) => (counts[t] ?? 0) > 0
      ),
    [counts]
  );

  const hasAcInInventory = (counts.ac ?? 0) > 0;
  const defaultPrimaryAppliance: QuestionnaireAnswers["primaryHeavyAppliance"] =
    initialAnswers?.primaryHeavyAppliance &&
    (initialAnswers.primaryHeavyAppliance === "none" ||
      availableTypes.includes(initialAnswers.primaryHeavyAppliance))
      ? initialAnswers.primaryHeavyAppliance
      : availableTypes[0] ?? "none";

  const [step, setStep] = useState<1 | 2>(1);
  const [propertyType, setPropertyType] = useState<PropertyType>(
    initialAnswers?.propertyType ?? (appliances.length > 0 ? "hotel" : "other")
  );
  const [roomCountInput, setRoomCountInput] = useState<string>(
    initialAnswers?.roomCount !== undefined ? String(initialAnswers.roomCount) : ""
  );
  const [acCountInput, setAcCountInput] = useState<string>(
    initialAnswers?.acCount !== undefined ? String(initialAnswers.acCount) : ""
  );
  const [periodChanges, setPeriodChanges] = useState<PeriodChangeOption[]>(
    initialAnswers?.periodChanges && !initialAnswers.skipped
      ? initialAnswers.periodChanges
      : ["not_sure"]
  );
  const [situationDescription, setSituationDescription] = useState<string>(
    initialAnswers?.situationDescription ?? ""
  );
  const [primaryHeavyAppliance, setPrimaryHeavyAppliance] = useState<
    QuestionnaireAnswers["primaryHeavyAppliance"]
  >(defaultPrimaryAppliance);
  const [prevHours, setPrevHours] = useState<number>(
    initialAnswers?.previousDailyHours ?? 4
  );
  const [currHours, setCurrHours] = useState<number>(
    initialAnswers?.currentDailyHours ?? 8
  );
  const [acSetpointRange, setAcSetpointRange] = useState<AcSetpointRange>(
    initialAnswers?.acSetpointRange ??
      (appliances.length > 0 && !hasAcInInventory ? "no_ac" : "23_24")
  );
  const [maintenanceStatus, setMaintenanceStatus] = useState<MaintenanceStatus>(
    initialAnswers?.maintenanceStatus ?? "unknown"
  );

  const togglePeriodChange = (option: PeriodChangeOption) => {
    if (option === "nothing_changed" || option === "not_sure") {
      setPeriodChanges([option]);
      return;
    }
    setPeriodChanges((prev) => {
      const cleaned = prev.filter(
        (item) => item !== "nothing_changed" && item !== "not_sure"
      );
      if (cleaned.includes(option)) {
        const remaining = cleaned.filter((item) => item !== option);
        return remaining.length > 0 ? remaining : ["not_sure"];
      }
      return [...cleaned, option];
    });
  };

  const isNothingChanged =
    periodChanges.length === 1 && periodChanges[0] === "nothing_changed";
  const showHoursSlider =
    primaryHeavyAppliance !== "none" && !isNothingChanged;

  const handleAcCountChange = (val: string) => {
    setAcCountInput(val);
    if (val.trim() === "0") {
      setAcSetpointRange("no_ac");
      if (primaryHeavyAppliance === "ac") {
        setPrimaryHeavyAppliance("none");
      }
    }
  };

  const handleSubmit = () => {
    const parsedRoomCount =
      roomCountInput.trim() === "" ? undefined : Number(roomCountInput);
    const parsedAcCount =
      acCountInput.trim() === "" ? undefined : Number(acCountInput);
    const trimmedSituation = situationDescription.trim();

    const candidate: QuestionnaireAnswers = {
      skipped: false,
      propertyType,
      ...(parsedRoomCount !== undefined && !Number.isNaN(parsedRoomCount)
        ? { roomCount: parsedRoomCount }
        : {}),
      ...(parsedAcCount !== undefined && !Number.isNaN(parsedAcCount)
        ? { acCount: parsedAcCount }
        : {}),
      periodChanges,
      ...(trimmedSituation.length > 0
        ? { situationDescription: trimmedSituation }
        : {}),
      primaryHeavyAppliance,
      ...(showHoursSlider
        ? { previousDailyHours: prevHours, currentDailyHours: currHours }
        : {}),
      acSetpointRange,
      maintenanceStatus,
    };
    const parsed = QuestionnaireAnswersSchema.parse(candidate);
    onStartInvestigation(parsed);
  };

  const handleSkip = () => {
    const skippedPayload = QuestionnaireAnswersSchema.parse(
      buildSkippedQuestionnaireAnswers(propertyType)
    );
    onStartInvestigation(skippedPayload);
  };

  return (
    <section className="card-brutal-hero overflow-hidden bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-[#0A0A0A]" />
          <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
            Describe Your Building &amp; Situation
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="border-2 border-[#0A0A0A] bg-[#0A0A0A] px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-[#FACC15]">
            Step {step} of 2
          </span>
          <span className="border-2 border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[11px] font-bold uppercase">
            USER REPORTED ≠ METER EVIDENCE
          </span>
        </div>
      </div>

      {/* Step Progress Tabs */}
      <div className="grid grid-cols-2 border-b-2 border-[#0A0A0A] bg-[#F4F1EA] font-mono text-xs font-bold uppercase">
        <button
          type="button"
          onClick={() => setStep(1)}
          className={`px-4 py-2 text-left transition-colors ${
            step === 1
              ? "bg-white text-[#0A0A0A] shadow-[inset_0_-3px_0_#0A0A0A]"
              : "text-[#404040] hover:bg-white/60"
          }`}
        >
          1. Describe Building &amp; Situation
        </button>
        <button
          type="button"
          onClick={() => setStep(2)}
          className={`border-l-2 border-[#0A0A0A] px-4 py-2 text-left transition-colors ${
            step === 2
              ? "bg-white text-[#0A0A0A] shadow-[inset_0_-3px_0_#0A0A0A]"
              : "text-[#404040] hover:bg-white/60"
          }`}
        >
          2. Equipment &amp; Operations
        </button>
      </div>

      <div className="space-y-6 p-5">
        {step === 1 ? (
          <>
            {/* Q1: Property Type & Building Scale (Rooms + ACs) */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <label
                  htmlFor="q-property-type"
                  className="block font-display text-sm font-bold uppercase tracking-tight"
                >
                  Q1. Property Type
                </label>
                <select
                  id="q-property-type"
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                  className="w-full border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs font-bold text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                >
                  {PROPERTY_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="q-room-count"
                  className="block font-display text-sm font-bold uppercase tracking-tight"
                >
                  Rooms / Zones (Optional)
                </label>
                <input
                  id="q-room-count"
                  type="number"
                  min={0}
                  max={500}
                  placeholder="e.g. 40"
                  value={roomCountInput}
                  onChange={(e) => setRoomCountInput(e.target.value)}
                  className="w-full border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs font-bold text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="q-ac-count"
                  className="block font-display text-sm font-bold uppercase tracking-tight"
                >
                  Number of ACs (0 if none)
                </label>
                <input
                  id="q-ac-count"
                  type="number"
                  min={0}
                  max={500}
                  placeholder="e.g. 30 or 0"
                  value={acCountInput}
                  onChange={(e) => handleAcCountChange(e.target.value)}
                  className="w-full border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs font-bold text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                />
              </div>
            </div>

            {/* Q2: What changed this billing period? (Multi-select chips) */}
            <div className="space-y-2.5 border-t-2 border-dashed border-[#0A0A0A]/40 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-display text-sm font-bold uppercase tracking-tight">
                  Q2. What changed this billing period?
                </p>
                <span className="font-mono text-[11px] text-[#404040]">
                  Multi-select chips · {periodChanges.length} selected
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {PERIOD_CHANGE_OPTIONS.map((opt) => {
                  const selected = periodChanges.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => togglePeriodChange(opt.value)}
                      className={`inline-flex items-center gap-1.5 border-2 border-[#0A0A0A] px-3 py-2 font-mono text-xs font-bold transition-all ${
                        selected
                          ? "bg-[#FACC15] text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A]"
                          : "bg-[#F4F1EA] text-[#0A0A0A] hover:bg-white"
                      }`}
                    >
                      {selected && <Check className="h-3.5 w-3.5" />}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Describe Your Situation (Free-text user context) */}
            <div className="space-y-2 border-t-2 border-dashed border-[#0A0A0A]/40 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="q-situation-description"
                  className="font-display text-sm font-bold uppercase tracking-tight"
                >
                  Describe Your Situation (In Your Own Words · Optional)
                </label>
                <span className="font-mono text-[11px] text-[#404040]">
                  {situationDescription.length}/500 · Treated as user-reported context
                </span>
              </div>
              <textarea
                id="q-situation-description"
                rows={3}
                maxLength={500}
                value={situationDescription}
                onChange={(e) => setSituationDescription(e.target.value)}
                placeholder="e.g. We run a 25-room hotel with 15 ACs (no AC on the 3rd floor). Last month we hosted a 4-day wedding group and kitchen chillers ran overnight..."
                className="w-full border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] placeholder:text-[#404040]/60 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
              />
            </div>
          </>
        ) : (
          <>
            <div
              className={`grid grid-cols-1 gap-4 ${
                acCountInput.trim() === "0" ? "md:grid-cols-2" : "md:grid-cols-3"
              }`}
            >
              {/* Q3: Primary heavy-load appliance category dropdown (from live inventory) */}
              <div className="space-y-1.5">
                <label
                  htmlFor="q-primary-appliance"
                  className="block font-display text-xs font-bold uppercase tracking-tight"
                >
                  Primary Heavy-Load Equipment
                </label>
                <select
                  id="q-primary-appliance"
                  value={primaryHeavyAppliance}
                  onChange={(e) =>
                    setPrimaryHeavyAppliance(
                      e.target.value as QuestionnaireAnswers["primaryHeavyAppliance"]
                    )
                  }
                  className="w-full border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs font-bold text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                >
                  {availableTypes.map((type) => (
                    <option key={type} value={type}>
                      {TYPE_META[type]} ({counts[type]} units)
                    </option>
                  ))}
                  <option value="none">
                    {availableTypes.length > 0
                      ? "None / Building-level only"
                      : "Building-level only (no inventory loaded)"}
                  </option>
                </select>
              </div>

              {/* Typical AC setpoint dropdown (hidden when user reported 0 ACs) */}
              {acCountInput.trim() !== "0" && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="q-ac-setpoint"
                    className="block font-display text-xs font-bold uppercase tracking-tight"
                  >
                    Typical AC Setpoint (If Applicable)
                  </label>
                  <select
                    id="q-ac-setpoint"
                    value={acSetpointRange}
                    onChange={(e) =>
                      setAcSetpointRange(e.target.value as AcSetpointRange)
                    }
                    className="w-full border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs font-bold text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                  >
                    {AC_SETPOINT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Maintenance / inspection status dropdown */}
              <div className="space-y-1.5">
                <label
                  htmlFor="q-maintenance-status"
                  className="block font-display text-xs font-bold uppercase tracking-tight"
                >
                  Equipment Maintenance Status
                </label>
                <select
                  id="q-maintenance-status"
                  value={maintenanceStatus}
                  onChange={(e) =>
                    setMaintenanceStatus(e.target.value as MaintenanceStatus)
                  }
                  className="w-full border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs font-bold text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                >
                  {MAINTENANCE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Q4: Conditional Daily Operating Hours Change Slider */}
            {showHoursSlider ? (
              <div className="space-y-3 border-t-2 border-dashed border-[#0A0A0A]/40 pt-5">
                <p className="font-display text-sm font-bold uppercase tracking-tight">
                  Q4. Daily Operating Hours Change (
                  {TYPE_META[primaryHeavyAppliance as ApplianceType] ??
                    "Primary Load"}
                  )
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3">
                    <div className="flex items-center justify-between font-mono text-xs font-bold">
                      <span>PREVIOUS HRS / DAY</span>
                      <span className="border border-[#0A0A0A] bg-white px-2 py-0.5">
                        {prevHours} hrs
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Previous daily operating hours"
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
                      <span className="border border-[#0A0A0A] bg-[#FACC15] px-2 py-0.5">
                        {currHours} hrs
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Current daily operating hours"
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
            ) : (
              <div className="border-2 border-dashed border-[#0A0A0A]/40 bg-[#F4F1EA] p-3 font-mono text-xs text-[#404040]">
                Q4 (Daily operating hours slider) skipped automatically because{" "}
                {isNothingChanged
                  ? '"Nothing changed" was selected in Step 1.'
                  : "no appliance inventory category is selected."}
              </div>
            )}
          </>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#0A0A0A] pt-4">
          <button
            type="button"
            disabled={isInvestigating}
            onClick={handleSkip}
            className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase disabled:opacity-50"
          >
            <SkipForward className="h-3.5 w-3.5" />
            Skip &amp; Run Council
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {step === 2 && (
              <button
                type="button"
                disabled={isInvestigating}
                onClick={() => setStep(1)}
                className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase disabled:opacity-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
            {step === 1 ? (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="btn-volt inline-flex items-center gap-2 px-5 py-2.5 text-sm"
              >
                Next: Equipment Context
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isInvestigating}
                onClick={handleSubmit}
                className="btn-volt inline-flex items-center gap-2 px-6 py-3 text-sm disabled:opacity-50"
              >
                {isInvestigating
                  ? "Running 4-Member Council..."
                  : "Start AI Investigation"}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

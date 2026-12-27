"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Minus,
  Plus,
  SkipForward,
  Trash2,
  UserCheck,
  Zap,
} from "lucide-react";
import {
  AC_SETPOINT_OPTIONS,
  MAINTENANCE_STATUS_OPTIONS,
  PERIOD_CHANGE_OPTIONS,
  QuestionnaireAnswersSchema,
  buildSkippedQuestionnaireAnswers,
} from "@/lib/ai/questionnaire-schema";
import {
  checkBusinessLoadAgainstBill,
  estimateEquipmentDefaults,
} from "@/lib/calculations/business-load-check";
import { formatInr } from "@/lib/calculations/format";
import { useLanguageStore } from "@/store/languageStore";
import { useInvestigationStore } from "@/store/investigationStore";
import { INDIA_DISCOMS } from "@/lib/report/build-complaint-draft";
import {
  CONSUMER_CATEGORIES,
  DISCOM_NAMES_HI,
  type ConsumerCategory,
} from "@/lib/utilities/provider-profile";
import { PAGE_STRINGS } from "@/lib/i18n/page-strings";
import { translateBusinessLoadSummary } from "@/lib/i18n/dynamic-labels";
import type {
  AcSetpointRange,
  ApplianceRecord,
  MaintenanceStatus,
  PeriodChangeOption,
  PropertyType,
  QuestionnaireAnswers,
  UserEnteredAppliance,
} from "@/types";

interface ContextualQuestionnaireProps {
  appliances: ApplianceRecord[];
  actualBilledDailyKwh?: number;
  ratePerKwh?: number;
  initialAnswers?: QuestionnaireAnswers | null;
  isInvestigating: boolean;
  onStartInvestigation: (answers: QuestionnaireAnswers) => void;
}

const QUICK_BUSINESS_EXAMPLES = [
  "2BHK / 3BHK House or Flat",
  "Multi-Flat Apartment Building",
  "Hotel / Hostel / PG",
  "Restaurant / Cafe",
  "Office / Clinic / Retail Shop",
];

const QUICK_APPLIANCE_CHIPS = [
  "Split AC (1.5T)",
  "Geyser / Water Heater",
  "Refrigerator",
  "Deep Freezer",
  "Ceiling Fan",
  "LED Lights",
  "Water Pump / Motor",
  "Washing Machine",
  "Induction / Coffee Machine",
  "TV / Computer",
];

function inferLegacyPropertyType(label: string): PropertyType {
  const clean = label.toLowerCase();
  if (clean.includes("hotel")) return "hotel";
  if (clean.includes("hostel")) return "hostel";
  if (clean.includes("pg")) return "pg";
  if (clean.includes("office") || clean.includes("clinic")) return "office";
  if (clean.includes("retail") || clean.includes("shop") || clean.includes("store")) {
    return "retail";
  }
  if (clean.includes("restaurant") || clean.includes("cafe") || clean.includes("bakery")) {
    return "restaurant";
  }
  return "other";
}

function buildInitialAppliancesFromInventory(
  appliances: ApplianceRecord[]
): UserEnteredAppliance[] {
  if (appliances.length === 0) return [];
  const grouped = new Map<
    string,
    { count: number; totalWatts: number; label: string }
  >();
  const labels: Record<string, string> = {
    ac: "Split AC",
    fan: "Ceiling Fan",
    led: "LED Light",
    tv: "TV",
    water_heater: "Water Heater / Geyser",
    refrigerator: "Refrigerator",
  };
  for (const app of appliances) {
    const cur = grouped.get(app.type) ?? {
      count: 0,
      totalWatts: 0,
      label: labels[app.type] ?? app.type,
    };
    cur.count += 1;
    cur.totalWatts += app.avgOperatingPowerWatts;
    grouped.set(app.type, cur);
  }
  return Array.from(grouped.entries()).map(([type, info]) => ({
    id: `inv-${type}`,
    name: info.label,
    quantity: info.count,
    watts: Math.round(info.totalWatts / info.count),
  }));
}

export function ContextualQuestionnaire({
  appliances,
  actualBilledDailyKwh = 0,
  ratePerKwh = 10,
  initialAnswers,
  isInvestigating,
  onStartInvestigation,
}: ContextualQuestionnaireProps) {
  const lang = useLanguageStore((s) => s.lang);
  const q = PAGE_STRINGS[lang].questionnaire;
  const hi = lang === "hi";
  const selectedDiscomId = useInvestigationStore((s) => s.selectedDiscomId);
  const consumerCategory = useInvestigationStore((s) => s.consumerCategory);
  const setProviderProfile = useInvestigationStore((s) => s.setProviderProfile);
  const [step, setStep] = useState<1 | 2>(1);

  const [businessTypeLabel, setBusinessTypeLabel] = useState<string>(
    initialAnswers?.businessTypeLabel ??
      (appliances.length > 0 ? "Hotel (Sample Demo)" : "")
  );
  const [roomCountInput, setRoomCountInput] = useState<string>(
    initialAnswers?.roomCount !== undefined ? String(initialAnswers.roomCount) : ""
  );
  const [periodChanges, setPeriodChanges] = useState<PeriodChangeOption[]>(
    initialAnswers?.periodChanges && !initialAnswers.skipped
      ? initialAnswers.periodChanges
      : ["not_sure"]
  );
  const [situationDescription, setSituationDescription] = useState<string>(
    initialAnswers?.situationDescription ?? ""
  );

  const [enteredAppliances, setEnteredAppliances] = useState<UserEnteredAppliance[]>(
    () =>
      initialAnswers?.enteredAppliances && initialAnswers.enteredAppliances.length > 0
        ? initialAnswers.enteredAppliances
        : buildInitialAppliancesFromInventory(appliances)
  );

  // Add-appliance free-form bar state
  const [draftName, setDraftName] = useState("");
  const [draftQty, setDraftQty] = useState("1");
  const [draftWatts, setDraftWatts] = useState("");
  const [draftHours, setDraftHours] = useState("");

  const [acSetpointRange, setAcSetpointRange] = useState<AcSetpointRange>(
    initialAnswers?.acSetpointRange ?? "23_24"
  );
  const [maintenanceStatus, setMaintenanceStatus] = useState<MaintenanceStatus>(
    initialAnswers?.maintenanceStatus ?? "unknown"
  );

  const parsedUnitCount =
    roomCountInput.trim() !== "" && Number(roomCountInput) > 0
      ? Math.round(Number(roomCountInput))
      : 1;

  const loadCheck = useMemo(
    () =>
      checkBusinessLoadAgainstBill({
        enteredAppliances,
        unitCount: parsedUnitCount,
        actualBilledDailyKwh,
        ratePerKwh,
        daysPerMonth: 30,
      }),
    [enteredAppliances, parsedUnitCount, actualBilledDailyKwh, ratePerKwh]
  );

  const hasAnyAc = enteredAppliances.some((a) =>
    /\b(ac|air\s*cond|split|window\s*ac|hvac|chiller)\b/i.test(a.name)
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

  const addAppliance = (nameInput: string, qtyNum = 1, wattsNum?: number, hoursNum?: number) => {
    const cleanName = nameInput.trim();
    if (!cleanName) return;
    const existingIdx = enteredAppliances.findIndex(
      (a) => a.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (existingIdx >= 0) {
      setEnteredAppliances((prev) =>
        prev.map((item, idx) =>
          idx === existingIdx
            ? { ...item, quantity: Math.min(500, item.quantity + qtyNum) }
            : item
        )
      );
      return;
    }
    const id = `eq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setEnteredAppliances((prev) => [
      ...prev,
      {
        id,
        name: cleanName,
        quantity: Math.max(1, Math.min(500, Math.round(qtyNum))),
        ...(wattsNum !== undefined && wattsNum > 0 ? { watts: wattsNum } : {}),
        ...(hoursNum !== undefined && hoursNum >= 0 ? { dailyHours: Math.min(24, hoursNum) } : {}),
      },
    ]);
  };

  const handleAddDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) return;
    const qty = Math.max(1, Number(draftQty) || 1);
    const w = draftWatts.trim() !== "" ? Number(draftWatts) : undefined;
    const h = draftHours.trim() !== "" ? Number(draftHours) : undefined;
    addAppliance(
      draftName,
      qty,
      w && Number.isFinite(w) && w > 0 ? w : undefined,
      h !== undefined && Number.isFinite(h) && h >= 0 ? h : undefined
    );
    setDraftName("");
    setDraftQty("1");
    setDraftWatts("");
    setDraftHours("");
  };

  const updateItem = (id: string, patch: Partial<UserEnteredAppliance>) => {
    setEnteredAppliances((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const removeItem = (id: string) => {
    setEnteredAppliances((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = () => {
    const cleanLabel = businessTypeLabel.trim();
    const inferredType = inferLegacyPropertyType(cleanLabel);
    const totalAcs = enteredAppliances
      .filter((a) => /\b(ac|air\s*cond|split|window\s*ac|hvac|chiller)\b/i.test(a.name))
      .reduce((s, a) => s + a.quantity, 0);

    const candidate: QuestionnaireAnswers = {
      skipped: false,
      propertyType: inferredType,
      ...(cleanLabel ? { businessTypeLabel: cleanLabel } : {}),
      ...(roomCountInput.trim() !== "" && Number(roomCountInput) >= 0
        ? { roomCount: Math.round(Number(roomCountInput)) }
        : {}),
      ...(enteredAppliances.length > 0 ? { acCount: totalAcs } : {}),
      periodChanges,
      ...(situationDescription.trim()
        ? { situationDescription: situationDescription.trim() }
        : {}),
      ...(enteredAppliances.length > 0 ? { enteredAppliances } : {}),
      primaryHeavyAppliance: hasAnyAc ? "ac" : "none",
      acSetpointRange: hasAnyAc ? acSetpointRange : "no_ac",
      maintenanceStatus,
    };

    const parsed = QuestionnaireAnswersSchema.parse(candidate);
    onStartInvestigation(parsed);
  };

  const handleSkip = () => {
    const skippedPayload = QuestionnaireAnswersSchema.parse(
      buildSkippedQuestionnaireAnswers(inferLegacyPropertyType(businessTypeLabel))
    );
    onStartInvestigation(skippedPayload);
  };

  const draftPreviewDefaults = draftName.trim()
    ? estimateEquipmentDefaults(draftName)
    : null;

  return (
    <section className="card-brutal-hero overflow-hidden bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-[#0A0A0A]" />
          <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
            {q.headerTitle}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="border-2 border-[#0A0A0A] bg-[#0A0A0A] px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-[#FACC15]">
            {q.stepOfTwo(step)}
          </span>
          <span className="border-2 border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[11px] font-bold uppercase">
            {q.userReportedBadge}
          </span>
        </div>
      </div>

      {/* Step Tabs */}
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
          {q.tab1}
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
          {q.tab2(enteredAppliances.length)}
        </button>
      </div>

      <div className="space-y-6 p-5">
        {step === 1 ? (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="space-y-2 md:col-span-8">
                <label
                  htmlFor="q-business-label"
                  className="block font-display text-sm font-bold uppercase tracking-tight"
                >
                  {q.businessLabel}
                </label>
                <input
                  id="q-business-label"
                  type="text"
                  maxLength={100}
                  value={businessTypeLabel}
                  onChange={(e) => setBusinessTypeLabel(e.target.value)}
                  placeholder={q.businessPlaceholder}
                  className="w-full border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs font-bold text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {QUICK_BUSINESS_EXAMPLES.map((ex, idx) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setBusinessTypeLabel(q.quickExamples[idx] ?? ex)}
                      className="border border-[#0A0A0A]/50 bg-[#F4F1EA] px-2 py-0.5 font-mono text-[10px] font-bold hover:bg-[#FACC15]"
                    >
                      {q.quickExamples[idx] ?? ex}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 md:col-span-4">
                <label
                  htmlFor="q-room-count"
                  className="block font-display text-sm font-bold uppercase tracking-tight"
                >
                  {q.unitsLabel}
                </label>
                <input
                  id="q-room-count"
                  type="number"
                  min={0}
                  max={500}
                  placeholder={q.unitsPlaceholder}
                  value={roomCountInput}
                  onChange={(e) => setRoomCountInput(e.target.value)}
                  className="w-full border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs font-bold text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                />
                <p className="font-mono text-[10px] text-[#404040]">{q.unitsHint}</p>
              </div>
            </div>

            {/* Optional Electricity Provider (DISCOM) & Consumer Category */}
            <div className="grid grid-cols-1 gap-4 border-t-2 border-dashed border-[#0A0A0A]/40 pt-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="q-discom"
                  className="block font-display text-xs font-bold uppercase tracking-tight"
                >
                  {hi ? "बिजली कंपनी / DISCOM (वैकल्पिक)" : "Electricity Provider / DISCOM (Optional)"}
                </label>
                <select
                  id="q-discom"
                  value={selectedDiscomId}
                  onChange={(e) => setProviderProfile({ discomId: e.target.value })}
                  className="w-full border-2 border-[#0A0A0A] bg-white px-3 py-2 font-mono text-xs font-bold"
                >
                  <option value="">
                    {hi ? "चयनित नहीं (बिल दर उपयोग करें)" : "Not specified (use bill rate)"}
                  </option>
                  {INDIA_DISCOMS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {hi ? DISCOM_NAMES_HI[d.id] ?? d.name : `${d.name} (${d.region})`}
                    </option>
                  ))}
                </select>
                <p className="font-mono text-[10px] text-[#404040]">
                  {hi
                    ? `अनुमानित प्रभावी दर: ₹${ratePerKwh}/kWh · शिकायत पोर्टल अपने आप चुना जाएगा।`
                    : `Active est. rate: ₹${ratePerKwh}/kWh · Auto-selects complaint portal.`}
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="q-consumer-category"
                  className="block font-display text-xs font-bold uppercase tracking-tight"
                >
                  {hi ? "कनेक्शन श्रेणी (वैकल्पिक)" : "Tariff / Connection Category (Optional)"}
                </label>
                <select
                  id="q-consumer-category"
                  value={consumerCategory}
                  onChange={(e) =>
                    setProviderProfile({ consumerCategory: e.target.value as ConsumerCategory })
                  }
                  className="w-full border-2 border-[#0A0A0A] bg-white px-3 py-2 font-mono text-xs font-bold"
                >
                  {CONSUMER_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {hi ? cat.labelHi : cat.labelEn}
                    </option>
                  ))}
                </select>
                <p className="font-mono text-[10px] text-[#404040]">
                  {hi
                    ? "स्लैब दरें कंपनी के अनुसार बदलती हैं — अपना प्रिंटेड बिल देखें।"
                    : "Slab rates vary by DISCOM & tariff order — verify on your bill."}
                </p>
              </div>
            </div>

            <div className="space-y-2 border-t-2 border-dashed border-[#0A0A0A]/40 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="q-situation-description"
                  className="font-display text-sm font-bold uppercase tracking-tight"
                >
                  {q.situationLabel}
                </label>
                <span className="font-mono text-[11px] text-[#404040]">
                  {situationDescription.length}/1000
                </span>
              </div>
              <textarea
                id="q-situation-description"
                rows={3}
                maxLength={1000}
                value={situationDescription}
                onChange={(e) => setSituationDescription(e.target.value)}
                placeholder={q.situationPlaceholder}
                className="w-full border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] placeholder:text-[#404040]/60 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
              />
            </div>

            <div className="space-y-2 border-t-2 border-dashed border-[#0A0A0A]/40 pt-5">
              <p className="font-display text-xs font-bold uppercase tracking-tight text-[#404040]">
                {q.quickTagsLabel}
              </p>
              <div className="flex flex-wrap gap-2">
                {PERIOD_CHANGE_OPTIONS.map((opt) => {
                  const selected = periodChanges.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => togglePeriodChange(opt.value)}
                      className={`inline-flex items-center gap-1.5 border-2 border-[#0A0A0A] px-2.5 py-1.5 font-mono text-xs font-bold transition-all ${
                        selected
                          ? "bg-[#FACC15] text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A]"
                          : "bg-[#F4F1EA] text-[#0A0A0A] hover:bg-white"
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" />}
                      {q.periodChanges[opt.value] ?? opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Free-form appliance adder (leave watts/hours blank to auto-estimate!) */}
            <form
              onSubmit={handleAddDraft}
              className="space-y-3 border-2 border-[#0A0A0A] bg-[#F4F1EA] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-sm font-bold uppercase">
                  {q.addEquipmentTitle}
                </span>
                <span className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                  {q.leaveBlankHint}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder={q.appliancePlaceholder}
                    aria-label="Appliance name"
                    className="w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-2 font-mono text-xs font-bold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={draftQty}
                    onChange={(e) => setDraftQty(e.target.value)}
                    placeholder={q.qtyPlaceholder}
                    aria-label="Appliance quantity"
                    className="w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-2 font-mono text-xs font-bold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    min={1}
                    max={50000}
                    value={draftWatts}
                    onChange={(e) => setDraftWatts(e.target.value)}
                    placeholder={
                      draftPreviewDefaults ? `~${draftPreviewDefaults.watts}W` : q.wattsPlaceholder
                    }
                    aria-label="Watts per unit (optional)"
                    className="w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-2 font-mono text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    min={0}
                    max={24}
                    step={0.5}
                    value={draftHours}
                    onChange={(e) => setDraftHours(e.target.value)}
                    placeholder={
                      draftPreviewDefaults ? `~${draftPreviewDefaults.dailyHours}h/d` : q.hrsPlaceholder
                    }
                    aria-label="Daily hours (optional)"
                    className="w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-2 font-mono text-xs"
                  />
                </div>
                <div className="sm:col-span-1">
                  <button
                    type="submit"
                    className="btn-volt flex h-full w-full items-center justify-center px-3 py-2 text-xs"
                    aria-label="Add appliance"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_APPLIANCE_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => addAppliance(chip, 1)}
                    className="border border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[10px] font-bold hover:bg-[#FACC15]"
                  >
                    + {q.quickChips[chip] ?? chip}
                  </button>
                ))}
              </div>
            </form>

            {/* Entered Appliances Table with Live +/- Quantity & Optional Watts/Hours */}
            {enteredAppliances.length > 0 ? (
              <div className="overflow-x-auto border-2 border-[#0A0A0A]">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="border-b-2 border-[#0A0A0A] bg-[#F4F1EA] uppercase">
                    <tr>
                      <th className="px-3 py-2">{q.tableAppliance}</th>
                      <th className="px-3 py-2 text-center">{q.tableQty}</th>
                      <th className="px-3 py-2 text-right">{q.tableWatts}</th>
                      <th className="px-3 py-2 text-right">{q.tableHrs}</th>
                      <th className="px-3 py-2 text-right">{q.tableEstKwh}</th>
                      <th className="px-3 py-2 text-center">{q.tableRemove}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0A0A0A]/20 bg-white">
                    {enteredAppliances.map((item) => {
                      const checked = loadCheck.items.find((c) => c.id === item.id);
                      const wattsVal = item.watts ?? checked?.wattsPerUnit ?? 200;
                      const hoursVal = item.dailyHours ?? checked?.dailyHours ?? 6;
                      return (
                        <tr key={item.id}>
                          <td className="px-3 py-2">
                            <p className="font-bold">{item.name}</p>
                            <p className="text-[10px] text-[#404040]">
                              {checked?.totalConnectedWatts.toLocaleString("en-IN")} {q.connectedSuffix} ·{" "}
                              {checked?.wattsSource === "estimated" ? q.estWatts : q.yourWatts}
                            </p>
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateItem(item.id, {
                                    quantity: Math.max(1, item.quantity - 1),
                                  })
                                }
                                className="border border-[#0A0A0A] bg-[#F4F1EA] p-1 hover:bg-[#FACC15]"
                                aria-label={`Decrease ${item.name} quantity`}
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <input
                                type="number"
                                min={1}
                                max={500}
                                value={item.quantity}
                                onChange={(e) =>
                                  updateItem(item.id, {
                                    quantity: Math.max(1, Math.min(500, Number(e.target.value) || 1)),
                                  })
                                }
                                className="w-12 border border-[#0A0A0A] py-0.5 text-center font-bold"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateItem(item.id, {
                                    quantity: Math.min(500, item.quantity + 1),
                                  })
                                }
                                className="border border-[#0A0A0A] bg-[#F4F1EA] p-1 hover:bg-[#FACC15]"
                                aria-label={`Increase ${item.name} quantity`}
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="number"
                              min={1}
                              max={50000}
                              value={wattsVal}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                if (Number.isFinite(v) && v > 0) updateItem(item.id, { watts: v });
                              }}
                              className="w-20 border border-[#0A0A0A] px-1.5 py-0.5 text-right font-bold"
                            />
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="number"
                              min={0}
                              max={24}
                              step={0.5}
                              value={hoursVal}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                if (Number.isFinite(v) && v >= 0 && v <= 24) {
                                  updateItem(item.id, { dailyHours: v });
                                }
                              }}
                              className="w-16 border border-[#0A0A0A] px-1.5 py-0.5 text-right font-bold"
                            />
                          </td>
                          <td className="px-3 py-2 text-right font-bold">
                            {checked?.dailyKwh ?? 0} kWh
                          </td>
                          <td className="px-3 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="btn-secondary p-1"
                              aria-label={`Remove ${item.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-[#FF4D4D]" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="border-2 border-dashed border-[#0A0A0A]/50 bg-[#F4F1EA] p-4 font-mono text-xs text-[#404040]">
                {q.emptyAppliances}
              </div>
            )}

            {/* Live Per-Unit Wattage & Bill Reconciliation Preview */}
            {actualBilledDailyKwh > 0 && (
              <div
                className={`border-2 border-[#0A0A0A] p-4 font-mono text-xs ${
                  loadCheck.status === "under_explained"
                    ? "bg-[#FFF3C4]"
                    : loadCheck.status === "aligned"
                      ? "bg-[#22C55E]/15"
                      : "bg-[#F4F1EA]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase">
                    <Zap className="h-4 w-4" />
                    {q.liveBillCheckTitle(parsedUnitCount)}
                  </span>
                  <span className="border border-[#0A0A0A] bg-white px-2 py-0.5 text-[10px] font-bold">
                    {PAGE_STRINGS[lang].investigation.explainedBadge(loadCheck.explainedPct)}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="border border-[#0A0A0A] bg-white p-2">
                    <span className="block text-[9px] uppercase text-[#404040]">
                      {q.yourAppliancesCard}
                    </span>
                    <strong>
                      {loadCheck.modeledDailyKwh} kWh/d ({loadCheck.modeledContinuousWatts} W avg)
                    </strong>
                  </div>
                  <div className="border border-[#0A0A0A] bg-white p-2">
                    <span className="block text-[9px] uppercase text-[#404040]">
                      {q.actualBillCard}
                    </span>
                    <strong>
                      {loadCheck.actualBilledDailyKwh} kWh/d ({loadCheck.actualBillContinuousWatts} W avg)
                    </strong>
                  </div>
                  <div className="border border-[#0A0A0A] bg-white p-2">
                    <span className="block text-[9px] uppercase text-[#404040]">
                      {q.perFlatCard}
                    </span>
                    <strong>
                      {loadCheck.perUnitActualDailyKwh} kWh/d ({loadCheck.perUnitActualWattsAvg} W)
                    </strong>
                  </div>
                  <div className="border border-[#0A0A0A] bg-white p-2">
                    <span className="block text-[9px] uppercase text-[#404040]">
                      {q.estMonthlyCard}
                    </span>
                    <strong>{formatInr(loadCheck.modeledDailyKwh * 30 * ratePerKwh)}/mo</strong>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-[#0A0A0A]">
                  {translateBusinessLoadSummary(loadCheck, lang)}
                </p>
              </div>
            )}

            {/* Optional AC setpoint & maintenance */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {hasAnyAc && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="q-ac-setpoint"
                    className="block font-display text-xs font-bold uppercase tracking-tight"
                  >
                    {q.acSetpointLabel}
                  </label>
                  <select
                    id="q-ac-setpoint"
                    value={acSetpointRange}
                    onChange={(e) => setAcSetpointRange(e.target.value as AcSetpointRange)}
                    className="w-full border-2 border-[#0A0A0A] bg-white px-3 py-2 font-mono text-xs font-bold"
                  >
                    {AC_SETPOINT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.value === "no_ac" ? q.noAcLabel : opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="q-maintenance-status"
                  className="block font-display text-xs font-bold uppercase tracking-tight"
                >
                  {q.maintenanceLabel}
                </label>
                <select
                  id="q-maintenance-status"
                  value={maintenanceStatus}
                  onChange={(e) => setMaintenanceStatus(e.target.value as MaintenanceStatus)}
                  className="w-full border-2 border-[#0A0A0A] bg-white px-3 py-2 font-mono text-xs font-bold"
                >
                  {MAINTENANCE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {q.maintenanceOptions[opt.value] ?? opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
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
            {q.skipBtn}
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
                {q.backBtn}
              </button>
            )}
            {step === 1 ? (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="btn-volt inline-flex items-center gap-2 px-5 py-2.5 text-sm"
              >
                {q.nextBtn}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isInvestigating}
                onClick={handleSubmit}
                className="btn-volt inline-flex items-center gap-2 px-6 py-3 text-sm disabled:opacity-50"
              >
                {isInvestigating ? q.submittingBtn : q.submitBtn}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

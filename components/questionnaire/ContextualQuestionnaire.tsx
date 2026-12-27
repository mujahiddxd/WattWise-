"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  SkipForward,
  Sparkles,
  Trash2,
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
import { useLanguageStore } from "@/store/languageStore";
import { useInvestigationStore } from "@/store/investigationStore";
import { PAGE_STRINGS } from "@/lib/i18n/page-strings";
import { INDIA_DISCOMS } from "@/lib/report/build-complaint-draft";
import {
  CONSUMER_CATEGORIES,
  DISCOM_NAMES_HI,
  type ConsumerCategory,
} from "@/lib/utilities/provider-profile";
import {
  checkBusinessLoadAgainstBill,
  estimateEquipmentDefaults,
  extractEquipmentFromQuestionnaire,
} from "@/lib/calculations/business-load-check";
import { formatInr } from "@/lib/calculations/format";
import type {
  AcSetpointRange,
  ApplianceRecord,
  EquipmentUsageEntry,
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

export const EQUIPMENT_PRESETS = [
  "Air Conditioners (AC)",
  "Water Heaters / Geysers",
  "Room Heaters / Space Heaters",
  "Refrigerators / Chillers",
  "Deep Freezers / Cold Storage",
  "LED / Common Lighting",
  "Signage / Exterior Lighting",
  "Ceiling Fans",
  "Air Coolers / Exhaust Fans",
  "Kitchen Ovens / Induction / Fryers",
  "Espresso / Coffee Machines",
  "Water Pumps / Borewell Motors",
  "Washing Machines / Dryers",
  "Dishwashers",
  "Elevators / Lifts",
  "TVs / Computers / POS / Servers",
  "EV Chargers",
  "UPS / Inverter Backup",
  "Other Equipment",
] as const;

const EQUIPMENT_PRESET_SET = new Set<string>(EQUIPMENT_PRESETS);

export function isAcEquipmentName(name: string): boolean {
  const lower = name.trim().toLowerCase();
  return (
    /\bacs?\b/.test(lower) ||
    lower.includes("air conditioner") ||
    lower.includes("air conditioning") ||
    lower.includes("hvac")
  );
}

export function shouldShowAcSetpoint(params: {
  acCountInput: string;
  equipmentItems: ReadonlyArray<Pick<EquipmentUsageEntry, "name">>;
}): boolean {
  const trimmed = params.acCountInput.trim();
  if (trimmed === "0") return false;
  if (params.equipmentItems.some((item) => isAcEquipmentName(item.name))) {
    return true;
  }
  const parsed = trimmed !== "" ? Number(trimmed) : NaN;
  return Number.isFinite(parsed) && parsed > 0;
}

function getFollowUpPresets(name: string): {
  question: string;
  presets: Array<{ label: string; watts: number }>;
} {
  if (/\b(gaming|gpu|workstation|pc|pcs|computer|computers|server|laptop)\b/i.test(name)) {
    return {
      question: "What PSU / system power draw per PC?",
      presets: [
        { label: "250W Office/Basic", watts: 250 },
        { label: "400W Mid Gaming", watts: 400 },
        { label: "650W High-End RTX", watts: 650 },
      ],
    };
  }
  if (/\b(cooler|coolers)\b/i.test(name)) {
    return {
      question: "What motor/fan size per cooler?",
      presets: [
        { label: "150W Room Cooler", watts: 150 },
        { label: "220W Desert Cooler", watts: 220 },
        { label: "350W Commercial", watts: 350 },
      ],
    };
  }
  if (/\b(ac|acs|air\s*cond|hvac|split|window)\b/i.test(name)) {
    return {
      question: "What tonnage / wattage per AC?",
      presets: [
        { label: "1000W 1-Ton", watts: 1000 },
        { label: "1500W 1.5-Ton", watts: 1500 },
        { label: "2200W 2-Ton", watts: 2200 },
      ],
    };
  }
  if (/\b(pump|motor|compressor|borewell)\b/i.test(name)) {
    return {
      question: "What HP / wattage per motor?",
      presets: [
        { label: "375W (0.5 HP)", watts: 375 },
        { label: "750W (1 HP)", watts: 750 },
        { label: "1500W (2 HP)", watts: 1500 },
      ],
    };
  }
  if (/\b(fridge|refrigerator|freezer|deep\s*freeze|cold\s*room|visicooler)\b/i.test(name)) {
    return {
      question: "What cooling size / compressor wattage per unit?",
      presets: [
        { label: "160W Fridge", watts: 160 },
        { label: "300W Freezer", watts: 300 },
        { label: "600W Cold Room", watts: 600 },
      ],
    };
  }
  if (/\b(oven|geyser|heater|boiler|espresso|coffee|fryer|induction|kettle|iron|dryer)\b/i.test(name)) {
    return {
      question: "What heating / element wattage per unit?",
      presets: [
        { label: "1000W Small", watts: 1000 },
        { label: "1500W Standard", watts: 1500 },
        { label: "2500W Commercial", watts: 2500 },
      ],
    };
  }
  return {
    question: `What is the power rating & daily runtime per ${name}?`,
    presets: [
      { label: "100W Light", watts: 100 },
      { label: "300W Medium", watts: 300 },
      { label: "1000W Heavy", watts: 1000 },
      { label: "2000W Industrial", watts: 2000 },
    ],
  };
}

function inferPrimaryCategory(
  items: EquipmentUsageEntry[]
): QuestionnaireAnswers["primaryHeavyAppliance"] {
  if (items.some((i) => isAcEquipmentName(i.name))) return "ac";
  const joined = items.map((i) => i.name.toLowerCase()).join(" ");
  if (joined.includes("geyser") || joined.includes("water heater") || joined.includes("heater"))
    return "water_heater";
  if (
    joined.includes("fridge") ||
    joined.includes("refrigerator") ||
    joined.includes("chiller") ||
    joined.includes("freezer") ||
    joined.includes("cold storage")
  )
    return "refrigerator";
  if (joined.includes("light") || joined.includes("led") || joined.includes("signage"))
    return "led";
  if (joined.includes("fan") || joined.includes("cooler") || joined.includes("exhaust"))
    return "fan";
  if (
    joined.includes("tv") ||
    joined.includes("computer") ||
    joined.includes("pos") ||
    joined.includes("server")
  )
    return "tv";
  return "none";
}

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
  const lang = useLanguageStore((s) => s.lang);
  const hi = lang === "hi";
  const pq = PAGE_STRINGS[lang].questionnaire;
  const pick = (en: string, h: string, mr: string, ta: string) =>
    lang === "hi" ? h : lang === "mr" ? mr : lang === "ta" ? ta : en;
  const selectedDiscomId = useInvestigationStore((s) => s.selectedDiscomId);
  const consumerCategory = useInvestigationStore((s) => s.consumerCategory);
  const setProviderProfile = useInvestigationStore((s) => s.setProviderProfile);
  const ratePerKwh = useInvestigationStore((s) =>
    s.tariffConfig.mode === "flat_demo"
      ? s.tariffConfig.flatRatePerKwh
      : s.tariffConfig.energyChargePerKwh
  );
  const normalizedBills = useInvestigationStore((s) => s.normalizedBills);
  const latestBill = normalizedBills[normalizedBills.length - 1];
  const actualBilledDailyKwh = latestBill?.dailyKwh ?? 0;

  const hasAcInInventory = (counts.ac ?? 0) > 0;

  const defaultEquipmentItems: EquipmentUsageEntry[] = useMemo(() => {
    if (initialAnswers?.equipmentItems && initialAnswers.equipmentItems.length > 0) {
      return initialAnswers.equipmentItems;
    }
    if (initialAnswers && !initialAnswers.skipped && initialAnswers.acCount === 0) {
      return [];
    }
    if (appliances.length > 0) {
      const items: EquipmentUsageEntry[] = [];
      if ((counts.ac ?? 0) > 0) {
        items.push({
          name: "Air Conditioners (AC)",
          count: counts.ac,
          previousDailyHours: 4,
          currentDailyHours: 8,
        });
      }
      if ((counts.led ?? 0) > 0) {
        items.push({
          name: "LED / Common Lighting",
          count: counts.led,
          previousDailyHours: 8,
          currentDailyHours: 10,
        });
      }
      return items;
    }
    return [
      {
        name: "Air Conditioners (AC)",
        count: 1,
        previousDailyHours: 6,
        currentDailyHours: 8,
      },
    ];
  }, [appliances.length, counts.ac, counts.led, initialAnswers]);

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
  const [equipmentItems, setEquipmentItems] = useState<EquipmentUsageEntry[]>(
    defaultEquipmentItems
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

  const syncAcEquipmentCount = (count: number) => {
    setEquipmentItems((prev) => {
      const hasAcRow = prev.some((e) => isAcEquipmentName(e.name));
      if (count <= 0) {
        return prev.filter((e) => !isAcEquipmentName(e.name));
      }
      if (hasAcRow) {
        return prev.map((e) =>
          isAcEquipmentName(e.name) ? { ...e, count } : e
        );
      }
      return [
        {
          name: "Air Conditioners (AC)",
          count,
          previousDailyHours: 4,
          currentDailyHours: 8,
        },
        ...prev,
      ];
    });
  };

  const [describerOverrides, setDescriberOverrides] = useState<
    Record<string, { watts: number; dailyHours: number }>
  >(() => {
    const init: Record<string, { watts: number; dailyHours: number }> = {};
    for (const a of initialAnswers?.enteredAppliances ?? []) {
      const def = estimateEquipmentDefaults(a.name);
      init[a.name.trim().toLowerCase()] = {
        watts: a.watts ?? def.watts,
        dailyHours: a.dailyHours ?? def.dailyHours,
      };
    }
    return init;
  });

  type ParsedDescriberItem = {
    id: string;
    name: string;
    quantity: number;
    watts?: number;
    dailyHours?: number;
    followUpQuestion?: string;
    aiNote?: string;
  };

  const [followUpInputs, setFollowUpInputs] = useState<Record<string, string>>({});
  const [aiDescriberResult, setAiDescriberResult] = useState<{
    text: string;
    source: string;
    items: ParsedDescriberItem[];
  } | null>(null);
  const [isParsingDescriber, setIsParsingDescriber] = useState(false);
  const syncedDescriberNamesRef = useRef<Set<string>>(new Set());

  const trimmedSituation = situationDescription.trim();
  const followUpsKey = JSON.stringify(followUpInputs);

  useEffect(() => {
    if (trimmedSituation.length < 3) {
      setAiDescriberResult(null);
      setIsParsingDescriber(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsParsingDescriber(true);
      try {
        const res = await fetch("/api/parse-equipment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: trimmedSituation,
            followUps: JSON.parse(followUpsKey) as Record<string, string>,
          }),
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          source?: string;
          items?: ParsedDescriberItem[];
        };
        if (Array.isArray(data.items) && !controller.signal.aborted) {
          setAiDescriberResult({
            text: trimmedSituation,
            source: data.source ?? "ai",
            items: data.items,
          });
        }
      } catch {
        // Ignore abort / network errors; local fallback remains active
      } finally {
        if (!controller.signal.aborted) {
          setIsParsingDescriber(false);
        }
      }
    }, 450);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedSituation, followUpsKey]);

  const detectedFromDescriber = useMemo<ParsedDescriberItem[]>(() => {
    const trimmed = situationDescription.trim();
    if (!trimmed) return [];
    if (aiDescriberResult && aiDescriberResult.text === trimmed) {
      return aiDescriberResult.items;
    }
    return extractEquipmentFromQuestionnaire({
      propertyType: "other",
      periodChanges: ["not_sure"],
      primaryHeavyAppliance: "none",
      acSetpointRange: "no_ac",
      maintenanceStatus: "unknown",
      situationDescription,
    });
  }, [situationDescription, aiDescriberResult]);

  const resolvedDescriberAppliances = useMemo(
    () =>
      detectedFromDescriber.map((item) => {
        const key = item.name.trim().toLowerCase();
        const def = estimateEquipmentDefaults(item.name);
        const ov = describerOverrides[key];
        return {
          ...item,
          watts: ov?.watts ?? item.watts ?? def.watts,
          dailyHours: ov?.dailyHours ?? item.dailyHours ?? def.dailyHours,
        };
      }),
    [detectedFromDescriber, describerOverrides]
  );

  const liveDescriberCheck = useMemo(() => {
    if (resolvedDescriberAppliances.length === 0) return null;
    return checkBusinessLoadAgainstBill({
      enteredAppliances: resolvedDescriberAppliances,
      unitCount: roomCountInput.trim() ? Number.parseInt(roomCountInput, 10) : undefined,
      actualBilledDailyKwh,
      ratePerKwh,
      daysPerMonth: latestBill?.billingDays ?? 30,
    });
  }, [resolvedDescriberAppliances, roomCountInput, actualBilledDailyKwh, ratePerKwh, latestBill]);

  const handleAcCountChange = (val: string) => {
    setAcCountInput(val);
    if (val.trim() === "0") {
      setAcSetpointRange("no_ac");
      syncAcEquipmentCount(0);
      return;
    }
    const n = Number(val);
    if (val.trim() !== "" && Number.isFinite(n) && n > 0) {
      syncAcEquipmentCount(Math.min(500, Math.round(n)));
      setAcSetpointRange((prev) => (prev === "no_ac" ? "23_24" : prev));
    }
  };

  const addEquipmentRow = () => {
    setEquipmentItems((prev) => [
      ...prev,
      {
        name: "Other Equipment",
        count: 1,
        previousDailyHours: 4,
        currentDailyHours: 6,
      },
    ]);
  };

  const syncAcPresenceFromItems = (nextItems: EquipmentUsageEntry[]) => {
    const nextHasAc = nextItems.some((item) => isAcEquipmentName(item.name));
    if (nextHasAc) {
      if (acCountInput.trim() === "0") {
        setAcCountInput("");
      }
      setAcSetpointRange((prev) => (prev === "no_ac" ? "23_24" : prev));
    } else {
      if (acCountInput.trim() !== "" && Number(acCountInput) > 0) {
        setAcCountInput("0");
      }
      setAcSetpointRange("no_ac");
    }
  };

  const updateEquipmentRow = (
    idx: number,
    patch: Partial<EquipmentUsageEntry>
  ) => {
    const nextItems = equipmentItems.map((item, i) =>
      i === idx ? { ...item, ...patch } : item
    );
    setEquipmentItems(nextItems);
    if (patch.name !== undefined) {
      syncAcPresenceFromItems(nextItems);
    }
  };

  const removeEquipmentRow = (idx: number) => {
    const nextItems = equipmentItems.filter((_, i) => i !== idx);
    setEquipmentItems(nextItems);
    syncAcPresenceFromItems(nextItems);
  };

  const hasAcPresent = shouldShowAcSetpoint({
    acCountInput,
    equipmentItems,
  });

  const goToStep2 = () => {
    const prevSynced = syncedDescriberNamesRef.current;
    const currentNames = new Set(
      resolvedDescriberAppliances.map((d) => d.name.trim().toLowerCase())
    );
    // Remove previously auto-added describer rows that are no longer in the latest description
    const nextItems = equipmentItems.filter((item) => {
      const lower = item.name.trim().toLowerCase();
      return !prevSynced.has(lower) || currentNames.has(lower);
    });

    if (resolvedDescriberAppliances.length > 0) {
      for (const detected of resolvedDescriberAppliances) {
        const lower = detected.name.trim().toLowerCase();
        const existingIdx = nextItems.findIndex(
          (item) =>
            item.name.trim().toLowerCase() === lower ||
            (isAcEquipmentName(item.name) && isAcEquipmentName(detected.name))
        );
        if (existingIdx >= 0) {
          nextItems[existingIdx] = {
            ...nextItems[existingIdx],
            count: detected.quantity,
            currentDailyHours: detected.dailyHours,
          };
        } else {
          nextItems.push({
            name: detected.name,
            count: detected.quantity,
            previousDailyHours: Math.max(
              0,
              Math.round(detected.dailyHours * 0.7 * 2) / 2
            ),
            currentDailyHours: detected.dailyHours,
          });
        }
      }
    }

    syncedDescriberNamesRef.current = currentNames;
    setEquipmentItems(nextItems);
    syncAcPresenceFromItems(nextItems);
    setStep(2);
  };

  const handleSubmit = () => {
    const parsedRoomCount =
      roomCountInput.trim() === "" ? undefined : Number(roomCountInput);
    const trimmedSituation = situationDescription.trim();

    // Detect mentions like "15 ACs", "15 more ACs", "10 ac" from free-text if acCount wasn't typed explicitly
    const acMatch = trimmedSituation.match(
      /\b(\d{1,3})\s+(?:more\s+|new\s+|extra\s+)?(?:acs?|air\s*conditioners?)\b/i
    );
    const inferredAcFromText = acMatch ? Number(acMatch[1]) : undefined;

    const parsedAcCount =
      acCountInput.trim() !== ""
        ? Number(acCountInput)
        : inferredAcFromText !== undefined && !Number.isNaN(inferredAcFromText)
          ? inferredAcFromText
          : undefined;

    let validEquip = equipmentItems.filter((e) => e.name.trim().length > 0);
    if (parsedAcCount !== undefined && !Number.isNaN(parsedAcCount)) {
      if (parsedAcCount === 0) {
        validEquip = validEquip.filter((e) => !isAcEquipmentName(e.name));
      } else {
        const hasAcRow = validEquip.some((e) => isAcEquipmentName(e.name));
        validEquip = hasAcRow
          ? validEquip.map((e) =>
              isAcEquipmentName(e.name) ? { ...e, count: parsedAcCount } : e
            )
          : [
              {
                name: "Air Conditioners (AC)",
                count: parsedAcCount,
                previousDailyHours: 4,
                currentDailyHours: 8,
              },
              ...validEquip,
            ];
      }
    }

    const firstEquip = validEquip[0];
    const finalHasAc =
      (parsedAcCount !== undefined && parsedAcCount > 0) ||
      validEquip.some((e) => isAcEquipmentName(e.name));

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
      ...(validEquip.length > 0 ? { equipmentItems: validEquip } : {}),
      ...(resolvedDescriberAppliances.length > 0
        ? {
            enteredAppliances: resolvedDescriberAppliances.map(
              ({ id, name, quantity, watts, dailyHours }) => ({
                id,
                name,
                quantity,
                watts,
                dailyHours,
              })
            ),
          }
        : {}),
      primaryHeavyAppliance: inferPrimaryCategory(validEquip),
      ...(firstEquip
        ? {
            previousDailyHours: firstEquip.previousDailyHours,
            currentDailyHours: firstEquip.currentDailyHours,
          }
        : {}),
      acSetpointRange: finalHasAc
        ? acSetpointRange === "no_ac"
          ? "23_24"
          : acSetpointRange
        : "no_ac",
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
            {pq.headerTitle}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border-2 border-[#0A0A0A] bg-[#0A0A0A] px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-[#FACC15]">
            {pq.stepOfTwo(step)}
          </span>
          <span className="rounded-full border-2 border-[#0A0A0A] bg-white px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase">
            {pick(
              "AI Uses Your Context",
              "AI आपकी जानकारी उपयोग करता है",
              "AI तुमची माहिती वापरतो",
              "AI உங்கள் தகவலைப் பயன்படுத்துகிறது"
            )}
          </span>
        </div>
      </div>

      {/* Step Progress Tabs */}
      <div className="grid grid-cols-2 border-b-[3px] border-[#0A0A0A] bg-[#F4F1EA] font-display text-sm font-bold uppercase tracking-tight">
        <button
          type="button"
          onClick={() => setStep(1)}
          className={`flex items-center gap-2.5 px-5 py-3 text-left transition-colors ${
            step === 1
              ? "bg-[#0A0A0A] text-[#FACC15]"
              : "text-[#404040] hover:bg-white hover:text-[#0A0A0A]"
          }`}
        >
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 font-mono text-xs font-bold ${
              step === 1
                ? "border-[#FACC15] bg-[#FACC15] text-[#0A0A0A]"
                : "border-[#0A0A0A] bg-white text-[#0A0A0A]"
            }`}
          >
            1
          </span>
          <span>
            {pick(
              "Your Situation & Building",
              "आपकी स्थिति और भवन",
              "तुमची परिस्थिती व इमारत",
              "உங்கள் சூழல் & கட்டிடம்"
            )}
          </span>
        </button>
        <button
          type="button"
          onClick={goToStep2}
          className={`flex items-center gap-2.5 border-l-[3px] border-[#0A0A0A] px-5 py-3 text-left transition-colors ${
            step === 2
              ? "bg-[#0A0A0A] text-[#FACC15]"
              : "text-[#404040] hover:bg-white hover:text-[#0A0A0A]"
          }`}
        >
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 font-mono text-xs font-bold ${
              step === 2
                ? "border-[#FACC15] bg-[#FACC15] text-[#0A0A0A]"
                : "border-[#0A0A0A] bg-white text-[#0A0A0A]"
            }`}
          >
            2
          </span>
          <span>
            {pick(
              "Your Equipment & Hours",
              "आपके उपकरण और घंटे",
              "तुमची उपकरणे व तास",
              "உங்கள் உபகரணங்கள் & நேரம்"
            )}
          </span>
        </button>
      </div>

      <div className="space-y-6 p-5">
        {step === 1 ? (
          <>
            {/* Optional Electricity Provider (DISCOM) & Consumer Category */}
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#0A0A0A]/20 bg-[#F4F1EA]/60 p-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="q-discom"
                  className="block font-display text-xs font-bold uppercase tracking-tight"
                >
                  {pick(
                    "Electricity Provider / DISCOM (Optional)",
                    "बिजली कंपनी / DISCOM (वैकल्पिक)",
                    "वीज कंपनी / DISCOM (ऐच्छिक)",
                    "மின் நிறுவனம் / DISCOM (விருப்பம்)"
                  )}
                </label>
                <select
                  id="q-discom"
                  value={selectedDiscomId}
                  onChange={(e) => setProviderProfile({ discomId: e.target.value })}
                  className="w-full rounded-lg border-2 border-[#0A0A0A] bg-white px-3 py-2 font-mono text-xs font-bold"
                >
                  <option value="">
                    {pick(
                      "Not specified (use bill rate)",
                      "चयनित नहीं (बिल दर उपयोग करें)",
                      "निवडलेले नाही (बिल दर वापरा)",
                      "தேர்வு செய்யவில்லை (பில் விகிதம்)"
                    )}
                  </option>
                  {INDIA_DISCOMS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {hi ? DISCOM_NAMES_HI[d.id] ?? d.name : `${d.name} (${d.region})`}
                    </option>
                  ))}
                </select>
                <p className="font-mono text-[10px] text-[#404040]">
                  {pick(
                    `Active est. rate: ₹${ratePerKwh}/kWh · Auto-selects complaint portal.`,
                    `अनुमानित प्रभावी दर: ₹${ratePerKwh}/kWh · शिकायत पोर्टल अपने आप चुना जाएगा।`,
                    `अंदाजित दर: ₹${ratePerKwh}/kWh · तक्रार पोर्टल आपोआप निवडले जाईल.`,
                    `மதிப்பிடப்பட்ட விகிதம்: ₹${ratePerKwh}/kWh · புகார் தளம் தானாகத் தேர்வு.`
                  )}
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="q-consumer-category"
                  className="block font-display text-xs font-bold uppercase tracking-tight"
                >
                  {pick(
                    "Tariff / Connection Category (Optional)",
                    "कनेक्शन श्रेणी (वैकल्पिक)",
                    "कनेक्शन श्रेणी (ऐच्छिक)",
                    "இணைப்பு வகை (விருப்பம்)"
                  )}
                </label>
                <select
                  id="q-consumer-category"
                  value={consumerCategory}
                  onChange={(e) =>
                    setProviderProfile({ consumerCategory: e.target.value as ConsumerCategory })
                  }
                  className="w-full rounded-lg border-2 border-[#0A0A0A] bg-white px-3 py-2 font-mono text-xs font-bold"
                >
                  {CONSUMER_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {hi ? cat.labelHi : cat.labelEn}
                    </option>
                  ))}
                </select>
                <p className="font-mono text-[10px] text-[#404040]">
                  {pick(
                    "Slab rates vary by DISCOM & tariff order — verify on your bill.",
                    "स्लैब दरें कंपनी के अनुसार बदलती हैं — अपना प्रिंटेड बिल देखें।",
                    "स्लॅब दर कंपनीनुसार बदलतात — तुमचे छापील बिल तपासा.",
                    "கட்டண விகிதங்கள் நிறுவனத்திற்கு ஏற்ப மாறும் — உங்கள் பில்லைப் பார்க்கவும்."
                  )}
                </p>
              </div>
            </div>

            {/* Free-text Situation First so AI reads user's actual story */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="q-situation-description"
                  className="font-display text-sm font-bold uppercase tracking-tight"
                >
                  {pick(
                    "Describe What Happened This Month (In Your Own Words)",
                    "इस महीने क्या हुआ, अपने शब्दों में बताएं",
                    "या महिन्यात काय घडले, तुमच्या शब्दांत सांगा",
                    "இந்த மாதம் என்ன நடந்தது (உங்கள் வார்த்தைகளில்)"
                  )}
                </label>
                <span className="font-mono text-[11px] text-[#404040]">
                  {situationDescription.length}/500
                </span>
              </div>
              <textarea
                id="q-situation-description"
                rows={3}
                maxLength={500}
                value={situationDescription}
                onChange={(e) => setSituationDescription(e.target.value)}
                placeholder={pq.situationPlaceholder}
                className="w-full rounded-xl border-2 border-[#0A0A0A] bg-white px-3.5 py-2.5 font-mono text-xs text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] placeholder:text-[#404040]/60 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
              />

              {isParsingDescriber && (
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#404040]">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse text-[#F59E0B]" />
                  AI is identifying equipment & wattage from your description...
                </p>
              )}

              {resolvedDescriberAppliances.length > 0 && liveDescriberCheck && (
                <div className="space-y-3 rounded-xl border-2 border-[#0A0A0A] bg-[#FFFDF7] p-4 shadow-[3px_3px_0px_#0A0A0A]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-xs font-bold uppercase tracking-tight text-[#0A0A0A]">
                        Detected Equipment — Quick Follow-Up Questions
                      </span>
                      {aiDescriberResult?.text === situationDescription.trim() &&
                        aiDescriberResult.source === "ai" && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#0A0A0A] bg-[#DCFCE7] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#14532D]">
                            <Sparkles className="h-2.5 w-2.5" />
                            AI Parsed
                          </span>
                        )}
                    </div>
                    <span
                      className={`rounded-full border border-[#0A0A0A] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        liveDescriberCheck.status === "over_estimated"
                          ? "bg-[#FF4D4D] text-white"
                          : liveDescriberCheck.status === "under_explained"
                            ? "bg-[#FACC15] text-[#0A0A0A]"
                            : "bg-[#22C55E] text-[#0A0A0A]"
                      }`}
                    >
                      {liveDescriberCheck.explainedPct}% of bill ({liveDescriberCheck.modeledDailyKwh} vs {liveDescriberCheck.actualBilledDailyKwh} kWh/day)
                    </span>
                  </div>

                  {liveDescriberCheck.status === "over_estimated" && (
                    <p className="rounded-lg border border-[#FF4D4D] bg-[#FEF2F2] px-3 py-2 font-mono text-[11px] font-bold text-[#991B1B]">
                      {liveDescriberCheck.checkSummary}
                    </p>
                  )}

                  <div className="space-y-3">
                    {resolvedDescriberAppliances.map((item) => {
                      const key = item.name.trim().toLowerCase();
                      const fallbackFollowUp = getFollowUpPresets(item.name);
                      const question = item.followUpQuestion ?? fallbackFollowUp.question;
                      const answerVal = followUpInputs[key] ?? "";
                      const estMonthlyCost = Math.round(
                        ((item.quantity * item.watts * item.dailyHours) / 1000) *
                          (latestBill?.billingDays ?? 30) *
                          ratePerKwh
                      );
                      return (
                        <div
                          key={item.id}
                          className="space-y-2 rounded-lg border border-[#0A0A0A]/25 bg-white p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-[#0A0A0A]">
                              {item.quantity}× {item.name}
                            </span>
                            <span className="font-mono text-[11px] font-bold text-[#262626]">
                              ≈ {formatInr(estMonthlyCost)}/mo at {item.watts}W × {item.dailyHours}h/day
                            </span>
                          </div>

                          <label className="block font-mono text-[11px] font-bold text-[#262626]">
                            {question}
                          </label>

                          <input
                            type="text"
                            value={answerVal}
                            onChange={(e) => {
                              const val = e.target.value;
                              setFollowUpInputs((prev) => ({
                                ...prev,
                                [key]: val,
                              }));
                            }}
                            placeholder="e.g. I use it occasionally for 4 hours, or 1500W for 2 hrs daily..."
                            className="w-full rounded-lg border-2 border-[#0A0A0A] bg-[#FFFDF7] px-3 py-1.5 font-mono text-xs text-[#0A0A0A] placeholder:text-[#404040]/60 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                          />

                          {item.aiNote && (
                            <p className="font-mono text-[11px] font-bold text-[#14532D]">
                              ✓ {item.aiNote}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Context Tags (optional shortcuts, never alter math) */}
            <div className="space-y-2 border-t border-dashed border-[#0A0A0A]/30 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-display text-xs font-bold uppercase tracking-tight text-[#404040]">
                  {pq.quickTagsLabel}
                </p>
                <span className="font-mono text-[11px] text-[#404040]">
                  {periodChanges.length}{" "}
                  {pick("selected", "चुने गए", "निवडले", "தேர்வு")}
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
                      className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#0A0A0A] px-3 py-1.5 font-mono text-xs font-bold transition-all ${
                        selected
                          ? "bg-[#FACC15] text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A]"
                          : "bg-[#F4F1EA] text-[#0A0A0A] hover:bg-white"
                      }`}
                    >
                      {selected && <Check className="h-3.5 w-3.5" />}
                      {pq.periodChanges[opt.value] ?? opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Building Type, Rooms, ACs */}
            <div className="grid grid-cols-1 gap-4 border-t border-dashed border-[#0A0A0A]/30 pt-4 md:grid-cols-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="q-property-type"
                  className="block font-display text-xs font-bold uppercase tracking-tight"
                >
                  {pick("Property Type", "भवन प्रकार", "इमारतीचा प्रकार", "கட்டிட வகை")}
                </label>
                <select
                  id="q-property-type"
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                  className="w-full rounded-xl border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs font-bold text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                >
                  {PROPERTY_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="q-room-count"
                  className="block font-display text-xs font-bold uppercase tracking-tight"
                >
                  {pq.unitsLabel}
                </label>
                <input
                  id="q-room-count"
                  type="number"
                  min={0}
                  max={500}
                  placeholder={pick("e.g. 40", "जैसे: 40", "उदा. 40", "எ.கா. 40")}
                  value={roomCountInput}
                  onChange={(e) => setRoomCountInput(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs font-bold text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="q-ac-count"
                  className="block font-display text-xs font-bold uppercase tracking-tight"
                >
                  {pick(
                    "Number of ACs (0 if none)",
                    "AC की संख्या (न हो तो 0)",
                    "AC ची संख्या (नसल्यास 0)",
                    "AC எண்ணிக்கை (இல்லையெனில் 0)"
                  )}
                </label>
                <input
                  id="q-ac-count"
                  type="number"
                  min={0}
                  max={500}
                  placeholder={pick("e.g. 30 or 0", "जैसे: 30 या 0", "उदा. 30 किंवा 0", "எ.கா. 30 அல்லது 0")}
                  value={acCountInput}
                  onChange={(e) => handleAcCountChange(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs font-bold text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                />
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Multi-Equipment List with Custom Names + Operating Hours */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display text-sm font-bold uppercase tracking-tight">
                    {pick(
                      "Describe Your Equipment & Operating Hours",
                      "अपने उपकरण और चलने के घंटे बताएं",
                      "तुमची उपकरणे व कामाचे तास सांगा",
                      "உங்கள் உபகரணங்கள் & இயங்கும் நேரம்"
                    )}
                  </p>
                  <p className="font-mono text-[11px] text-[#404040]">
                    {pick(
                      "Add any machines, ACs, heaters, or kitchen gear and how many hours/day they ran.",
                      "कोई भी मशीन, AC, हीटर या किचन उपकरण और प्रतिदिन चलने के घंटे जोड़ें।",
                      "कोणत्याही मशीन्स, AC, हीटर किंवा किचन उपकरणे आणि तास जोडा.",
                      "இயந்திரங்கள், AC, ஹீட்டர் மற்றும் இயங்கும் மணிநேரத்தைச் சேர்க்கவும்."
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addEquipmentRow}
                  className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs uppercase"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {pick("Add Equipment", "उपकरण जोड़ें", "उपकरण जोडा", "உபகரணம் சேர்")}
                </button>
              </div>

              <div className="space-y-2.5">
                {equipmentItems.length === 0 && (
                  <p className="rounded-xl border-2 border-dashed border-[#0A0A0A]/40 bg-[#F4F1EA]/70 px-4 py-3 font-mono text-xs text-[#404040]">
                    No equipment listed yet. Click <strong>Add Equipment</strong> above to add heaters, chillers, lights, motors, or other loads.
                  </p>
                )}
                {equipmentItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 items-end gap-2.5 rounded-xl border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3 md:grid-cols-[1.4fr_1.4fr_0.7fr_0.8fr_0.8fr_auto]"
                  >
                    <div className="space-y-1">
                      <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                        Preset Type
                      </label>
                      <select
                        value={
                          EQUIPMENT_PRESET_SET.has(item.name)
                            ? item.name
                            : "Other Equipment"
                        }
                        onChange={(e) =>
                          updateEquipmentRow(idx, { name: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#0A0A0A] bg-white px-2.5 py-2 font-mono text-xs font-bold"
                      >
                        {EQUIPMENT_PRESETS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                        Instrument Name
                      </label>
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) =>
                          updateEquipmentRow(idx, { name: e.target.value })
                        }
                        placeholder="e.g. Espresso Machine"
                        className="w-full rounded-lg border border-[#0A0A0A] bg-white px-2.5 py-2 font-mono text-xs font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                        Units
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        value={item.count ?? 1}
                        onChange={(e) =>
                          updateEquipmentRow(idx, {
                            count: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-full rounded-lg border border-[#0A0A0A] bg-white px-2.5 py-2 font-mono text-xs font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                        Prev Hrs/Day
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        value={item.previousDailyHours}
                        onChange={(e) =>
                          updateEquipmentRow(idx, {
                            previousDailyHours: Math.min(
                              24,
                              Math.max(0, Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="w-full rounded-lg border border-[#0A0A0A] bg-white px-2.5 py-2 font-mono text-xs font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                        Curr Hrs/Day
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        value={item.currentDailyHours}
                        onChange={(e) =>
                          updateEquipmentRow(idx, {
                            currentDailyHours: Math.min(
                              24,
                              Math.max(0, Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="w-full rounded-lg border border-[#0A0A0A] bg-[#FFF3C4] px-2.5 py-2 font-mono text-xs font-bold"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => removeEquipmentRow(idx)}
                      className="rounded-lg border border-[#0A0A0A] bg-white p-2 text-[#FF4D4D] hover:bg-[#FEF2F2]"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div
              className={`grid grid-cols-1 gap-4 border-t border-dashed border-[#0A0A0A]/30 pt-4 ${
                hasAcPresent ? "md:grid-cols-2" : "md:grid-cols-1"
              }`}
            >
              {hasAcPresent && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="q-ac-setpoint"
                    className="block font-display text-xs font-bold uppercase tracking-tight"
                  >
                    {pq.acSetpointLabel}
                  </label>
                  <select
                    id="q-ac-setpoint"
                    value={acSetpointRange === "no_ac" ? "23_24" : acSetpointRange}
                    onChange={(e) =>
                      setAcSetpointRange(e.target.value as AcSetpointRange)
                    }
                    className="w-full rounded-xl border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs font-bold text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                  >
                    {AC_SETPOINT_OPTIONS.filter((opt) => opt.value !== "no_ac").map(
                      (opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      )
                    )}
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="q-maintenance-status"
                  className="block font-display text-xs font-bold uppercase tracking-tight"
                >
                  {pq.maintenanceLabel}
                </label>
                <select
                  id="q-maintenance-status"
                  value={maintenanceStatus}
                  onChange={(e) =>
                    setMaintenanceStatus(e.target.value as MaintenanceStatus)
                  }
                  className="w-full rounded-xl border-2 border-[#0A0A0A] bg-white px-3 py-2.5 font-mono text-xs font-bold text-[#0A0A0A] shadow-[3px_3px_0px_#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                >
                  {MAINTENANCE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {pq.maintenanceOptions[opt.value] ?? opt.label}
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
            {pick("Skip & Run AI", "छोड़ें और AI चलाएं", "वगळा व AI चालवा", "தவிர்த்து AI இயக்கு")}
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
                {pq.backBtn}
              </button>
            )}
            {step === 1 ? (
              <button
                type="button"
                onClick={goToStep2}
                className="btn-volt inline-flex items-center gap-2 px-5 py-2.5 text-sm"
              >
                {pick(
                  "Next: Your Equipment",
                  "अगला: आपके उपकरण",
                  "पुढे: तुमची उपकरणे",
                  "அடுத்து: உங்கள் உபகரணங்கள்"
                )}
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
                  ? pick(
                      "Reviewing Your Info...",
                      "जानकारी जांची जा रही है...",
                      "माहिती तपासली जात आहे...",
                      "தகவல் சரிபார்க்கப்படுகிறது..."
                    )
                  : pick(
                      "Get Plain-English Answer",
                      "सरल हिंदी में जवाब पाएं",
                      "सोप्या मराठीत उत्तर मिळवा",
                      "எளிய தமிழில் பதில் பெறுக"
                    )}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

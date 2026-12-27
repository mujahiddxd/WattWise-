"use client";

import { create } from "zustand";
import type {
  AttributionResult,
  BillRecord,
  DetectedAnomaly,
  ExhibitMap,
  InvestigationResult,
  NormalizedBillRecord,
  QuestionnaireAnswers,
  ReconciliationSummary,
  TariffBreakdown,
  TariffConfig,
} from "@/types";
import {
  DEFAULT_DEMO_TARIFF,
  runClientInvestigationEngine,
  type SerializableHotelDataset,
} from "@/lib/calculations/client-engine";
import { roundTo, validateBillingPeriods } from "@/lib/calculations/normalization";
import {
  QuestionnaireAnswersSchema,
  formatQuestionnaireSummary,
} from "@/lib/ai/questionnaire-schema";
import type { SupportedLanguage } from "@/lib/i18n/translations";
import {
  getIllustrativeTariffTemplate,
  type ConsumerCategory,
} from "@/lib/utilities/provider-profile";

export type DataSourceMode = "hotel_demo" | "uploaded_csv";

interface InvestigationStoreState {
  hydrated: boolean;
  language: SupportedLanguage;
  investigationId: string;
  dataSourceMode: DataSourceMode;
  uploadedFileName: string | null;

  /** Immutable original Hotel Demo dataset (never mutated by CSV imports or simulations). */
  originalHotelDataset: SerializableHotelDataset | null;

  /** Active bills currently displayed on the Overview Dashboard. */
  activeBills: BillRecord[];
  normalizedBills: NormalizedBillRecord[];
  attribution: AttributionResult | null;
  anomalies: DetectedAnomaly[];
  reconciliation: ReconciliationSummary | null;
  tariffConfig: TariffConfig;
  userModifiedTariff: boolean;
  selectedDiscomId: string;
  consumerCategory: ConsumerCategory;
  currentTariffBreakdown: TariffBreakdown | null;
  exhibits: ExhibitMap;

  /** Evidence Drawer UI state. */
  activeExhibitId: string | null;

  /** Phase 4–6 Investigation state (generated ONCE per investigation; separate from simulation). */
  questionnaireAnswers: QuestionnaireAnswers | null;
  investigationResult: InvestigationResult | null;
  isInvestigating: boolean;
  appliedActionIds: string[];

  /** Actions */
  hydrateFromServer: (payload: {
    investigationId: string;
    dataset: SerializableHotelDataset;
    reconciliation: ReconciliationSummary;
    normalizedBills: NormalizedBillRecord[];
    attribution: AttributionResult;
    anomalies: DetectedAnomaly[];
    currentTariffBreakdown: TariffBreakdown;
    exhibits: ExhibitMap;
  }) => void;
  setTariffConfig: (config: TariffConfig) => void;
  setProviderProfile: (patch: {
    discomId?: string;
    consumerCategory?: ConsumerCategory;
  }) => void;
  applyUploadedBills: (bills: BillRecord[], fileName: string) => void;
  appendBillPeriod: (
    bill: BillRecord,
    sourceLabel?: string
  ) => { ok: true } | { ok: false; error: string };
  resetToHotelDemo: () => void;
  openExhibit: (exhibitId: string) => void;
  closeExhibit: () => void;
  saveQuestionnaireAnswers: (answers: QuestionnaireAnswers) => void;
  setIsInvestigating: (val: boolean) => void;
  saveInvestigationResult: (result: InvestigationResult) => void;
  toggleAppliedAction: (actionId: string) => void;
  startNewInvestigation: () => void;
  setLanguage: (lang: SupportedLanguage) => void;
}

function buildUploadedBillsState(params: {
  bills: BillRecord[];
  fileName: string;
  tariffConfig: TariffConfig;
  userModifiedTariff: boolean;
}) {
  const { bills, fileName, tariffConfig, userModifiedTariff } = params;
  const uploadInvestigationId = `inv-upload-${Date.now()}`;
  const provisional = runClientInvestigationEngine({
    investigationId: uploadInvestigationId,
    bills,
    tariffConfig,
  });
  const latest = provisional.normalizedBills[provisional.normalizedBills.length - 1];
  const nextTariffConfig: TariffConfig =
    !userModifiedTariff && latest && latest.effectiveRatePerKwh > 0
      ? {
          ...tariffConfig,
          mode: "flat_demo",
          flatRatePerKwh: roundTo(latest.effectiveRatePerKwh, 2),
          tariffLabel: `Derived from Uploaded Bill (₹${roundTo(latest.effectiveRatePerKwh, 2)}/kWh, editable)`,
        }
      : tariffConfig;
  const recomputed =
    nextTariffConfig === tariffConfig
      ? provisional
      : runClientInvestigationEngine({
          investigationId: uploadInvestigationId,
          bills,
          tariffConfig: nextTariffConfig,
        });

  return {
    investigationId: uploadInvestigationId,
    dataSourceMode: "uploaded_csv" as const,
    uploadedFileName: fileName,
    tariffConfig: nextTariffConfig,
    activeBills: bills,
    normalizedBills: recomputed.normalizedBills,
    attribution: recomputed.attribution,
    anomalies: recomputed.anomalies,
    reconciliation: null,
    currentTariffBreakdown: recomputed.currentTariffBreakdown,
    exhibits: recomputed.exhibits,
    activeExhibitId: null,
    questionnaireAnswers: null,
    investigationResult: null,
    isInvestigating: false,
    appliedActionIds: [] as string[],
  };
}

export const useInvestigationStore = create<InvestigationStoreState>((set, get) => ({
  hydrated: false,
  language: "en",
  investigationId: "inv-hotel-greenstay-2026-08",
  dataSourceMode: "hotel_demo",
  uploadedFileName: null,

  originalHotelDataset: null,
  activeBills: [],
  normalizedBills: [],
  attribution: null,
  anomalies: [],
  reconciliation: null,
  tariffConfig: DEFAULT_DEMO_TARIFF,
  userModifiedTariff: false,
  selectedDiscomId: "",
  consumerCategory: "commercial_lt",
  currentTariffBreakdown: null,
  exhibits: {},

  activeExhibitId: null,
  questionnaireAnswers: null,
  investigationResult: null,
  isInvestigating: false,
  appliedActionIds: [],

  hydrateFromServer: (payload) => {
    if (get().hydrated) return;
    set({
      hydrated: true,
      investigationId: payload.investigationId,
      dataSourceMode: "hotel_demo",
      uploadedFileName: null,
      originalHotelDataset: payload.dataset,
      activeBills: payload.dataset.bills,
      normalizedBills: payload.normalizedBills,
      attribution: payload.attribution,
      anomalies: payload.anomalies,
      reconciliation: payload.reconciliation,
      currentTariffBreakdown: payload.currentTariffBreakdown,
      exhibits: payload.exhibits,
    });
  },

  setTariffConfig: (config) => {
    const state = get();
    const latest = state.normalizedBills[state.normalizedBills.length - 1];
    if (!latest) {
      set({ tariffConfig: config });
      return;
    }
    // Simulation/tariff adjustments NEVER mutate historical [E#] exhibits.
    const updatedBreakdown = runClientInvestigationEngine({
      investigationId: state.investigationId,
      bills: state.activeBills,
      tariffConfig: config,
      hotelContext:
        state.dataSourceMode === "hotel_demo" && state.originalHotelDataset
          ? {
              hourlyConsumption: state.originalHotelDataset.hourlyConsumption,
              occupancy: state.originalHotelDataset.occupancy,
              appliances: state.originalHotelDataset.appliances,
              operatingSchedules: state.originalHotelDataset.operatingSchedules,
            }
          : undefined,
    }).currentTariffBreakdown;
    set({
      tariffConfig: config,
      userModifiedTariff: true,
      currentTariffBreakdown: updatedBreakdown,
    });
  },

  setProviderProfile: (patch) => {
    const state = get();
    const nextDiscomId = patch.discomId ?? state.selectedDiscomId;
    const nextCategory = patch.consumerCategory ?? state.consumerCategory;

    // Selecting a DISCOM updates the editable itemized tariff template so
    // Digital Twin, Savings Lab, and Audit Report reflect the provider's
    // illustrative rate immediately — without mutating actual bill totals.
    let nextTariffConfig = state.tariffConfig;
    let nextUserModified = state.userModifiedTariff;
    if (nextDiscomId) {
      nextTariffConfig = getIllustrativeTariffTemplate(nextDiscomId, nextCategory);
      nextUserModified = true;
    } else if (patch.discomId === "") {
      const latest = state.normalizedBills[state.normalizedBills.length - 1];
      nextTariffConfig =
        state.dataSourceMode === "uploaded_csv" && latest && latest.effectiveRatePerKwh > 0
          ? {
              ...DEFAULT_DEMO_TARIFF,
              mode: "flat_demo",
              flatRatePerKwh: roundTo(latest.effectiveRatePerKwh, 2),
              tariffLabel: `Derived from Uploaded Bill (₹${roundTo(latest.effectiveRatePerKwh, 2)}/kWh, editable)`,
            }
          : DEFAULT_DEMO_TARIFF;
      nextUserModified = false;
    }

    const latest = state.normalizedBills[state.normalizedBills.length - 1];
    const updatedBreakdown = latest
      ? runClientInvestigationEngine({
          investigationId: state.investigationId,
          bills: state.activeBills,
          tariffConfig: nextTariffConfig,
          hotelContext:
            state.dataSourceMode === "hotel_demo" && state.originalHotelDataset
              ? {
                  hourlyConsumption: state.originalHotelDataset.hourlyConsumption,
                  occupancy: state.originalHotelDataset.occupancy,
                  appliances: state.originalHotelDataset.appliances,
                  operatingSchedules: state.originalHotelDataset.operatingSchedules,
                }
              : undefined,
        }).currentTariffBreakdown
      : state.currentTariffBreakdown;

    set({
      selectedDiscomId: nextDiscomId,
      consumerCategory: nextCategory,
      tariffConfig: nextTariffConfig,
      userModifiedTariff: nextUserModified,
      currentTariffBreakdown: updatedBreakdown,
    });
  },

  applyUploadedBills: (bills, fileName) => {
    const { tariffConfig, userModifiedTariff } = get();
    set(
      buildUploadedBillsState({
        bills,
        fileName,
        tariffConfig,
        userModifiedTariff,
      })
    );
  },

  appendBillPeriod: (bill, sourceLabel) => {
    const { activeBills, tariffConfig, userModifiedTariff, uploadedFileName } = get();
    const duplicateLabel = activeBills.find(
      (b) => b.billLabel.trim().toLowerCase() === bill.billLabel.trim().toLowerCase()
    );
    if (duplicateLabel) {
      return {
        ok: false,
        error: `A billing period named "${bill.billLabel}" already exists. Edit the label before confirming.`,
      };
    }

    const combined = [...activeBills, bill].sort((a, b) =>
      a.startDate.localeCompare(b.startDate)
    );
    const check = validateBillingPeriods(combined);
    if (!check.valid) {
      const reason =
        check.overlappingPeriods[0] ||
        check.invalidDateRanges[0] ||
        "Billing period conflicts with existing records.";
      return { ok: false, error: reason };
    }

    const nextFileName =
      sourceLabel || uploadedFileName || bill.sourceFile || "ocr-bill";

    set(
      buildUploadedBillsState({
        bills: combined,
        fileName: nextFileName,
        tariffConfig,
        userModifiedTariff,
      })
    );

    return { ok: true };
  },

  resetToHotelDemo: () => {
    const orig = get().originalHotelDataset;
    if (!orig) return;
    const hotelInvId = "inv-hotel-greenstay-2026-08";
    const recomputed = runClientInvestigationEngine({
      investigationId: hotelInvId,
      bills: orig.bills,
      tariffConfig: DEFAULT_DEMO_TARIFF,
      hotelContext: {
        hourlyConsumption: orig.hourlyConsumption,
        occupancy: orig.occupancy,
        appliances: orig.appliances,
        operatingSchedules: orig.operatingSchedules,
      },
    });
    set({
      investigationId: hotelInvId,
      dataSourceMode: "hotel_demo",
      uploadedFileName: null,
      tariffConfig: DEFAULT_DEMO_TARIFF,
      userModifiedTariff: false,
      activeBills: orig.bills,
      normalizedBills: recomputed.normalizedBills,
      attribution: recomputed.attribution,
      anomalies: recomputed.anomalies,
      reconciliation: recomputed.reconciliation,
      currentTariffBreakdown: recomputed.currentTariffBreakdown,
      exhibits: recomputed.exhibits,
      activeExhibitId: null,
      questionnaireAnswers: null,
      investigationResult: null,
      isInvestigating: false,
      appliedActionIds: [],
    });
  },

  openExhibit: (exhibitId) => set({ activeExhibitId: exhibitId }),
  closeExhibit: () => set({ activeExhibitId: null }),

  saveQuestionnaireAnswers: (answers) => {
    const validated = QuestionnaireAnswersSchema.parse(answers);
    const submittedAnswers: QuestionnaireAnswers = {
      ...validated,
      submittedAt: new Date().toISOString(),
    };
    const state = get();
    const exhibitsCopy: ExhibitMap = { ...state.exhibits };
    const stableKey = `user_input:questionnaire:${state.investigationId}`;
    const existingUserEntry = Object.values(exhibitsCopy).find(
      (e) => e.stableKey === stableKey
    );
    const id = existingUserEntry?.id ?? `E${Object.keys(exhibitsCopy).length + 1}`;
    const valueLabel = formatQuestionnaireSummary(submittedAnswers);

    exhibitsCopy[id] = Object.freeze({
      id,
      investigationId: state.investigationId,
      stableKey,
      title: "Contextual Questionnaire Response (USER REPORTED ≠ METER EVIDENCE)",
      sourceType: "user_input",
      value: valueLabel,
      syntheticData: false,
      rawReference: Object.freeze({
        label: "USER REPORTED ≠ METER EVIDENCE",
        disclaimer: "Self-reported context from user — NOT verified meter evidence.",
        ...submittedAnswers,
        periodChanges: Object.freeze([...submittedAnswers.periodChanges]),
      }),
    });

    set({
      questionnaireAnswers: submittedAnswers,
      exhibits: exhibitsCopy,
    });
  },

  setIsInvestigating: (val) => set({ isInvestigating: val }),

  saveInvestigationResult: (result) =>
    set({
      investigationResult: result,
      isInvestigating: false,
    }),

  toggleAppliedAction: (actionId) => {
    const current = get().appliedActionIds;
    if (current.includes(actionId)) {
      set({ appliedActionIds: current.filter((id) => id !== actionId) });
    } else {
      // Never duplicate an already applied recommendation
      set({ appliedActionIds: [...current, actionId] });
    }
  },

  startNewInvestigation: () =>
    set({
      questionnaireAnswers: null,
      investigationResult: null,
      isInvestigating: false,
      appliedActionIds: [],
    }),

  setLanguage: (language) => set({ language }),
}));

"use client";

import { useEffect, useMemo } from "react";
import { useInvestigationStore } from "@/store/investigationStore";
import { useSimulationStore } from "@/store/simulationStore";
import { buildHotelConservationActions } from "@/lib/recommendations/hotel-actions";
import { computeWholeBuildingSimulation } from "@/lib/simulation/hotel-savings-lab";
import { buildBuildingPlanActions } from "@/lib/simulation/savings-plan";
import {
  buildEnteredApplianceActions,
  checkBusinessLoadAgainstBill,
  extractEquipmentFromQuestionnaire,
} from "@/lib/calculations/business-load-check";
import { resolveActiveBuildingModel } from "@/lib/calculations/active-model";
import {
  resolveActiveRatePerKwh,
  type SerializableHotelDataset,
} from "@/lib/calculations/client-engine";
import type {
  AttributionResult,
  ConservationAction,
  DetectedAnomaly,
  ExhibitMap,
  NormalizedBillRecord,
  ReconciliationSummary,
  TariffBreakdown,
} from "@/types";

export interface HotelPageInitialData {
  investigationId: string;
  dataset: SerializableHotelDataset;
  reconciliation: ReconciliationSummary;
  normalizedBills: NormalizedBillRecord[];
  attribution: AttributionResult;
  anomalies: DetectedAnomaly[];
  currentTariffBreakdown: TariffBreakdown;
  exhibits: ExhibitMap;
}

/**
 * Shared client hook hydrating the Zustand investigation store once from SSR
 * props and deriving the synchronized active building model, tariff rate,
 * conservation actions, and whole-building simulation.
 */
export function useActiveInvestigationModel(
  initialData: HotelPageInitialData,
  options?: { includeSimulation?: boolean }
) {
  const includeSimulation = options?.includeSimulation ?? true;

  const hydrateFromServer = useInvestigationStore((s) => s.hydrateFromServer);
  const hydrated = useInvestigationStore((s) => s.hydrated);
  const investigationId = useInvestigationStore((s) => s.investigationId);
  const dataSourceMode = useInvestigationStore((s) => s.dataSourceMode);
  const uploadedFileName = useInvestigationStore((s) => s.uploadedFileName);
  const originalHotelDataset = useInvestigationStore((s) => s.originalHotelDataset);
  const normalizedBills = useInvestigationStore((s) => s.normalizedBills);
  const attribution = useInvestigationStore((s) => s.attribution);
  const anomalies = useInvestigationStore((s) => s.anomalies);
  const exhibits = useInvestigationStore((s) => s.exhibits);
  const tariffConfig = useInvestigationStore((s) => s.tariffConfig);
  const currentTariffBreakdown = useInvestigationStore((s) => s.currentTariffBreakdown);
  const questionnaireAnswers = useInvestigationStore((s) => s.questionnaireAnswers);
  const appliedActionIds = useInvestigationStore((s) => s.appliedActionIds);
  const toggleAppliedAction = useInvestigationStore((s) => s.toggleAppliedAction);

  const roomOverrides = useSimulationStore((s) => s.roomOverrides);
  const globalControls = useSimulationStore((s) => s.globalControls);
  const beeSetpointPctPerDegree = useSimulationStore((s) => s.beeSetpointPctPerDegree);
  const customBuilding = useSimulationStore((s) => s.customBuilding);
  const customDevices = useSimulationStore((s) => s.customDevices);
  const customPlanActions = useSimulationStore((s) => s.customPlanActions);
  const applyActionOverrides = useSimulationStore((s) => s.applyActionOverrides);
  const clearActionOverrides = useSimulationStore((s) => s.clearActionOverrides);

  useEffect(() => {
    hydrateFromServer(initialData);
  }, [hydrateFromServer, initialData]);

  const dataset = originalHotelDataset ?? initialData.dataset;
  const bills = hydrated ? normalizedBills : initialData.normalizedBills;
  const activeAttribution = hydrated ? attribution : initialData.attribution;
  const activeAnomalies = hydrated ? anomalies : initialData.anomalies;
  const activeExhibits = hydrated ? exhibits : initialData.exhibits;
  const activeTariffBreakdown = hydrated
    ? currentTariffBreakdown
    : initialData.currentTariffBreakdown;

  const latestBill = bills[bills.length - 1];
  const prevLabel =
    bills[bills.length - 2]?.billLabel ?? bills[0]?.billLabel ?? "July 2026";
  const targetLabel = latestBill?.billLabel ?? "August 2026";
  const actualBilledDailyKwh = latestBill?.dailyKwh ?? 0;

  // Compute cycle days across prior bills (or all uploaded bills), defaulting to 30 for standard demo.
  const billingCycleDays = useMemo(() => {
    if (bills.length === 0) return 30;
    const refBills = bills.length >= 2 ? bills.slice(0, -1) : bills;
    const avg =
      refBills.reduce((s, b) => s + b.billingDays, 0) / refBills.length;
    const rounded = Math.round(avg);
    return rounded > 0 ? rounded : 30;
  }, [bills]);

  const ratePerKwh = resolveActiveRatePerKwh({
    tariffConfig,
    currentTariffBreakdown: activeTariffBreakdown,
    latestBill,
    bills,
  });

  const activeModel = useMemo(
    () =>
      resolveActiveBuildingModel({
        dataSourceMode,
        hotelDataset: dataset,
        customBuilding,
        customDevices,
        targetBillLabel: targetLabel,
        actualBilledDailyKwh,
      }),
    [dataSourceMode, dataset, customBuilding, customDevices, targetLabel, actualBilledDailyKwh]
  );

  const businessLoadCheck = useMemo(
    () =>
      checkBusinessLoadAgainstBill({
        enteredAppliances: extractEquipmentFromQuestionnaire(questionnaireAnswers),
        unitCount: questionnaireAnswers?.roomCount,
        actualBilledDailyKwh,
        ratePerKwh,
        daysPerMonth: billingCycleDays,
      }),
    [questionnaireAnswers, actualBilledDailyKwh, ratePerKwh, billingCycleDays]
  );

  const availableActions = useMemo(() => {
    const modelActions = activeModel
      ? buildHotelConservationActions({
          appliances: activeModel.appliances,
          operatingSchedules: activeModel.operatingSchedules,
          occupancy: activeModel.occupancy,
          replacementOptions: dataset.replacementOptions,
          normalizedBills: bills,
          anomalies: activeAnomalies,
          ratePerKwh,
          daysPerMonth: billingCycleDays,
        })
      : [];

    const enteredActions = buildEnteredApplianceActions({
      loadCheck: businessLoadCheck,
      ratePerKwh,
      daysPerMonth: billingCycleDays,
    });

    const buildingPlanActions = buildBuildingPlanActions({
      dataSourceMode,
      normalizedBills: bills,
      attribution: activeAttribution,
      questionnaireAnswers,
      ratePerKwh,
      beeSetpointPctPerDegree,
      daysPerMonth: billingCycleDays,
    });

    const seen = new Set<string>();
    const combined: ConservationAction[] = [];

    // Avoid double-counting identical appliance categories when the active
    // hotel/building model already generates deterministic actions for them.
    const modelActionKey = (act: ConservationAction): string | null => {
      const id = act.id.toLowerCase();
      const title = act.title.toLowerCase();
      if (id.includes("ac") || /\bac\b|air\s*cond|cooling|hvac/.test(title)) return "ac";
      if (id.includes("bldc") || id.includes("fan") || /\bfans?\b/.test(title)) return "fan";
      if (id.includes("geyser") || id.includes("heater") || /geyser|water\s*heater/.test(title))
        return "water_heater";
      if (id.includes("fridge") || /fridge|refrigerator|freezer|cooler/.test(title))
        return "refrigerator";
      if (id.includes("lighting") || id.includes("overnight") || /\bleds?\b|light/.test(title))
        return "led";
      return null;
    };

    const coveredByModel = new Set<string>();
    for (const act of modelActions) {
      if (!seen.has(act.id)) {
        seen.add(act.id);
        combined.push(act);
      }
      const key = modelActionKey(act);
      if (key) coveredByModel.add(key);
    }

    const dedupedEntered =
      modelActions.length > 0
        ? enteredActions.filter((act) => {
            const key = modelActionKey(act);
            return !key || !coveredByModel.has(key);
          })
        : enteredActions;

    for (const act of [
      ...dedupedEntered,
      ...buildingPlanActions,
      ...customPlanActions,
    ]) {
      if (!seen.has(act.id)) {
        seen.add(act.id);
        combined.push(act);
      }
    }
    return combined;
  }, [
    activeModel,
    dataset.replacementOptions,
    bills,
    activeAnomalies,
    ratePerKwh,
    billingCycleDays,
    businessLoadCheck,
    dataSourceMode,
    activeAttribution,
    questionnaireAnswers,
    beeSetpointPctPerDegree,
    customPlanActions,
  ]);

  const simResult = useMemo(
    () =>
      includeSimulation && activeModel
        ? computeWholeBuildingSimulation({
            appliances: activeModel.appliances,
            operatingSchedules: activeModel.operatingSchedules,
            occupancy: activeModel.occupancy,
            replacementOptions: dataset.replacementOptions,
            previousBillLabel: prevLabel,
            targetBillLabel: targetLabel,
            roomOverrides,
            globalControls,
            beeSetpointPctPerDegree,
            ratePerKwh,
            daysPerMonth: billingCycleDays,
          })
        : null,
    [
      includeSimulation,
      activeModel,
      dataset.replacementOptions,
      prevLabel,
      targetLabel,
      roomOverrides,
      globalControls,
      beeSetpointPctPerDegree,
      ratePerKwh,
      billingCycleDays,
    ]
  );

  const toggleActionWithOverrides = (action: ConservationAction) => {
    const wasApplied = appliedActionIds.includes(action.id);
    toggleAppliedAction(action.id);
    if (wasApplied) clearActionOverrides(action);
    else applyActionOverrides(action);
  };

  return {
    investigationId,
    dataSourceMode,
    uploadedFileName,
    dataset,
    bills,
    latestBill,
    prevLabel,
    targetLabel,
    actualBilledDailyKwh,
    billingCycleDays,
    activeAttribution,
    activeAnomalies,
    activeExhibits,
    ratePerKwh,
    activeModel,
    businessLoadCheck,
    availableActions,
    simResult,
    appliedActionIds,
    beeSetpointPctPerDegree,
    customDevices,
    customPlanActions,
    toggleActionWithOverrides,
    toggleAppliedAction,
    applyActionOverrides,
    clearActionOverrides,
  };
}

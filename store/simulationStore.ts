"use client";

import { create } from "zustand";
import type { ConservationAction } from "@/types";
import type { GeneratedCustomBuilding } from "@/lib/simulation/custom-building";
import {
  buildCustomDeviceEntries,
  type CustomDeviceEntry,
  type CustomDeviceInput,
} from "@/lib/calculations/brand-catalog";

export interface RoomSimulationOverride {
  acShutdown?: boolean;
  /** Effective compressor hours/day override for this room's AC. */
  acDailyHours?: number;
  /** Positive = warmer setpoint (e.g. +2°C toward 24°C), modeled with editable BEE 6%/°C. */
  acSetpointDeltaC?: number;
  /** Optional replacement option IDs applied to this room's AC or fan. */
  acOptionId?: string;
  fanOptionId?: string;
}

export interface GlobalSimulatorControls {
  /** Percentage delta (-50..+30) applied to occupied AC operating hours. */
  acHoursDeltaPct: number;
  /** Warmer setpoint shift (-2..+4°C) using editable BEE 6%/°C assumption. */
  acSetpointDeltaC: number;
  /** Optional replacement fan option ID applied globally across hotel fans. */
  fanOptionId?: string;
  /** Optional replacement AC option ID applied globally across hotel ACs. */
  acOptionId?: string;
  /** Hours/day delta (-4..+4) applied to room/corridor LED fixtures. */
  lightingHoursDelta: number;
  /** Modeled occupancy scale percentage (50..100%). */
  occupancyScalePct: number;
  /** Hours/day delta (-0.4..+0.6) applied to water heaters. */
  waterHeaterHoursDelta: number;
  /** Toggles reverting overnight common-area LED/fan schedules to prior baseline. */
  optimizeOvernightSchedules: boolean;
}

export const DEFAULT_GLOBAL_CONTROLS: GlobalSimulatorControls = {
  acHoursDeltaPct: 0,
  acSetpointDeltaC: 0,
  lightingHoursDelta: 0,
  occupancyScalePct: 100,
  waterHeaterHoursDelta: 0,
  optimizeOvernightSchedules: false,
};

interface SimulationStoreState {
  // Digital Twin camera / viewport controls
  selectedFloor: number | null;
  explodeFloors: boolean;
  selectedRoomNumber: string | null;
  heatmapEnabled: boolean;
  viewMode: "3d" | "2d";
  cameraResetTick: number;

  // Editable assumption (BEE ~6% cooling savings per 1°C toward 24°C)
  beeSetpointPctPerDegree: number;

  // Editable CEA CO₂ Baseline emission factor (default v22.0 FY 2025-26: 0.675 kg CO₂/kWh)
  emissionFactorKgPerKwh: number;

  // Interactive room-level simulation overrides (NEVER mutate originalHotelDataset)
  roomOverrides: Record<string, RoomSimulationOverride>;

  // Phase 9 global conservation simulator controls
  globalControls: GlobalSimulatorControls;

  // Optional user-configured custom 3D building (never mutates originalHotelDataset)
  customBuilding: GeneratedCustomBuilding | null;

  // User-added real-brand custom devices (never mutates originalHotelDataset)
  customDevices: CustomDeviceEntry[];

  // User-drafted custom savings plan actions (added inside /savings)
  customPlanActions: ConservationAction[];

  // Actions
  selectFloor: (floor: number | null) => void;
  toggleExplodeFloors: () => void;
  selectRoom: (roomNumber: string | null) => void;
  toggleHeatmap: () => void;
  setViewMode: (mode: "3d" | "2d") => void;
  triggerCameraReset: () => void;
  setRoomAcShutdown: (roomNumber: string, shutdown: boolean) => void;
  setRoomAcHours: (roomNumber: string, hours: number) => void;
  setRoomSetpointDelta: (roomNumber: string, deltaC: number) => void;
  setRoomAcOption: (roomNumber: string, optionId: string | undefined) => void;
  setRoomFanOption: (roomNumber: string, optionId: string | undefined) => void;
  resetRoomOverrides: (roomNumber: string) => void;
  setGlobalControl: <K extends keyof GlobalSimulatorControls>(
    key: K,
    value: GlobalSimulatorControls[K]
  ) => void;
  setBeeSetpointPctPerDegree: (pct: number) => void;
  setEmissionFactorKgPerKwh: (factor: number) => void;
  applyActionOverrides: (action: ConservationAction) => void;
  clearActionOverrides: (action: ConservationAction) => void;
  setCustomBuilding: (building: GeneratedCustomBuilding | null) => void;
  addCustomDevices: (
    input: CustomDeviceInput,
    existingApplianceIds?: string[]
  ) => CustomDeviceEntry[];
  removeCustomDevice: (applianceId: string) => void;
  clearCustomDevices: () => void;
  addCustomPlanAction: (input: {
    title: string;
    explanation: string;
    investmentInr: number;
    projectedMonthlySavingsInr: number;
    ratePerKwh: number;
  }) => ConservationAction;
  removeCustomPlanAction: (actionId: string) => void;
  resetSimulation: () => void;
}

export const useSimulationStore = create<SimulationStoreState>((set, get) => ({
  selectedFloor: null,
  explodeFloors: false,
  selectedRoomNumber: null,
  heatmapEnabled: true,
  viewMode: "3d",
  cameraResetTick: 0,

  beeSetpointPctPerDegree: 6,
  emissionFactorKgPerKwh: 0.675,
  roomOverrides: {},
  globalControls: DEFAULT_GLOBAL_CONTROLS,
  customBuilding: null,
  customDevices: [],
  customPlanActions: [],

  selectFloor: (floor) => set({ selectedFloor: floor }),
  toggleExplodeFloors: () => set((s) => ({ explodeFloors: !s.explodeFloors })),
  selectRoom: (roomNumber) => set({ selectedRoomNumber: roomNumber }),
  toggleHeatmap: () => set((s) => ({ heatmapEnabled: !s.heatmapEnabled })),
  setViewMode: (mode) => set({ viewMode: mode }),
  triggerCameraReset: () =>
    set((s) => ({
      selectedFloor: null,
      selectedRoomNumber: null,
      explodeFloors: false,
      cameraResetTick: s.cameraResetTick + 1,
    })),

  setRoomAcShutdown: (roomNumber, shutdown) =>
    set((s) => ({
      roomOverrides: {
        ...s.roomOverrides,
        [roomNumber]: {
          ...s.roomOverrides[roomNumber],
          acShutdown: shutdown,
        },
      },
    })),

  setRoomAcHours: (roomNumber, hours) =>
    set((s) => ({
      roomOverrides: {
        ...s.roomOverrides,
        [roomNumber]: {
          ...s.roomOverrides[roomNumber],
          acShutdown: hours <= 0,
          acDailyHours: Math.max(0, Math.min(24, hours)),
        },
      },
    })),

  setRoomSetpointDelta: (roomNumber, deltaC) =>
    set((s) => ({
      roomOverrides: {
        ...s.roomOverrides,
        [roomNumber]: {
          ...s.roomOverrides[roomNumber],
          acSetpointDeltaC: Math.max(-4, Math.min(6, deltaC)),
        },
      },
    })),

  setRoomAcOption: (roomNumber, optionId) =>
    set((s) => ({
      roomOverrides: {
        ...s.roomOverrides,
        [roomNumber]: {
          ...s.roomOverrides[roomNumber],
          acOptionId: optionId,
        },
      },
    })),

  setRoomFanOption: (roomNumber, optionId) =>
    set((s) => ({
      roomOverrides: {
        ...s.roomOverrides,
        [roomNumber]: {
          ...s.roomOverrides[roomNumber],
          fanOptionId: optionId,
        },
      },
    })),

  resetRoomOverrides: (roomNumber) =>
    set((s) => {
      const next = { ...s.roomOverrides };
      delete next[roomNumber];
      return { roomOverrides: next };
    }),

  setGlobalControl: (key, value) =>
    set((s) => ({
      globalControls: {
        ...s.globalControls,
        [key]: value,
      },
    })),

  setBeeSetpointPctPerDegree: (pct) =>
    set({ beeSetpointPctPerDegree: Math.max(0, Math.min(12, pct)) }),

  setEmissionFactorKgPerKwh: (factor) =>
    set({
      emissionFactorKgPerKwh: Math.max(
        0,
        Math.min(2, Number.isFinite(factor) ? factor : 0.675)
      ),
    }),

  applyActionOverrides: (action) => {
    const next = { ...get().roomOverrides };
    const nextGlobal = { ...get().globalControls };
    if (action.id === "act-shutdown-unoccupied-acs") {
      for (const rn of action.affectedRooms) {
        next[rn] = { ...next[rn], acShutdown: true };
      }
    } else if (action.id === "act-optimize-overnight-schedules") {
      nextGlobal.optimizeOvernightSchedules = true;
    } else if (action.id === "act-replace-10-fans-bldc") {
      for (const rn of action.affectedRooms) {
        if (!["Corridors", "Reception", "Kitchen"].includes(rn)) {
          next[rn] = { ...next[rn], fanOptionId: "opt-fan-bldc-atomberg" };
        }
      }
    } else if (action.id === "plan-raise-ac-setpoint-24c") {
      nextGlobal.acSetpointDeltaC = Math.max(nextGlobal.acSetpointDeltaC, 2);
    }
    set({ roomOverrides: next, globalControls: nextGlobal });
  },

  clearActionOverrides: (action) => {
    const next = { ...get().roomOverrides };
    const nextGlobal = { ...get().globalControls };
    if (action.id === "act-shutdown-unoccupied-acs") {
      for (const rn of action.affectedRooms) {
        if (next[rn]) {
          const copy = { ...next[rn] };
          delete copy.acShutdown;
          next[rn] = copy;
        }
      }
    } else if (action.id === "act-optimize-overnight-schedules") {
      nextGlobal.optimizeOvernightSchedules = false;
    } else if (action.id === "act-replace-10-fans-bldc") {
      for (const rn of action.affectedRooms) {
        if (next[rn]) {
          const copy = { ...next[rn] };
          delete copy.fanOptionId;
          next[rn] = copy;
        }
      }
    } else if (action.id === "plan-raise-ac-setpoint-24c") {
      nextGlobal.acSetpointDeltaC = 0;
    }
    set({ roomOverrides: next, globalControls: nextGlobal });
  },

  setCustomBuilding: (building) =>
    set((s) => ({
      customBuilding: building,
      roomOverrides: {},
      selectedFloor: null,
      selectedRoomNumber: null,
      cameraResetTick: s.cameraResetTick + 1,
    })),

  addCustomDevices: (input, existingApplianceIds = []) => {
    const currentIds = get().customDevices.map((d) => d.appliance.id);
    const created = buildCustomDeviceEntries(input, [
      ...existingApplianceIds,
      ...currentIds,
    ]);
    set((s) => ({
      customDevices: [...s.customDevices, ...created],
    }));
    return created;
  },

  removeCustomDevice: (applianceId) =>
    set((s) => ({
      customDevices: s.customDevices.filter(
        (d) => d.appliance.id !== applianceId
      ),
    })),

  clearCustomDevices: () => set({ customDevices: [] }),

  addCustomPlanAction: (input) => {
    const invest = Math.max(0, Math.round(input.investmentInr));
    const monthlySav = Math.max(0, Math.round(input.projectedMonthlySavingsInr));
    const safeRate = input.ratePerKwh > 0 ? input.ratePerKwh : 10;
    const monthlyKwh = Number((monthlySav / safeRate).toFixed(1));
    const paybackMonths =
      invest === 0 ? 0 : monthlySav > 0 ? Number((invest / monthlySav).toFixed(1)) : null;

    const action: ConservationAction = {
      id: `custom-plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: input.title.trim(),
      category: invest === 0 ? "schedule_optimization" : "appliance_replacement",
      affectedApplianceIds: [],
      affectedRooms: [],
      explanation:
        input.explanation.trim() ||
        "User-drafted action added to the building savings plan.",
      estimatedDailyKwhReduction: Number((monthlyKwh / 30).toFixed(2)),
      estimatedMonthlyKwhReduction: monthlyKwh,
      investmentInr: invest,
      projectedMonthlySavingsInr: monthlySav,
      projectedAnnualSavingsInr: monthlySav * 12,
      paybackMonths,
      recoversInvestment: invest === 0 || monthlySav > 0,
      evidenceIds: [],
      assumptionNote: `User-entered estimate at ₹${safeRate}/kWh. Not field-measured.`,
    };
    set((s) => ({
      customPlanActions: [...s.customPlanActions, action],
    }));
    return action;
  },

  removeCustomPlanAction: (actionId) =>
    set((s) => ({
      customPlanActions: s.customPlanActions.filter((a) => a.id !== actionId),
    })),

  resetSimulation: () =>
    set({
      roomOverrides: {},
      globalControls: DEFAULT_GLOBAL_CONTROLS,
    }),
}));

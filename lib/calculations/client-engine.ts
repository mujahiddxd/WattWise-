import type {
  ApplianceRecord,
  AttributionResult,
  BillRecord,
  DetectedAnomaly,
  ExhibitMap,
  HourlyConsumptionRecord,
  NormalizedBillRecord,
  OccupancyRecord,
  OperatingSchedulesFile,
  ReconciliationSummary,
  TariffBreakdown,
  TariffConfig,
} from "@/types";
import { detectAnomalies } from "./anomaly-detection";
import { calculateAttribution } from "./attribution";
import { ExhibitRegistry } from "./exhibits";
import { normalizeAllBills } from "./normalization";
import { reconcileHotelDataset } from "./reconcile";
import {
  DEFAULT_DEMO_TARIFF,
  EDITABLE_ITEMIZED_TARIFF_TEMPLATE,
  calculateBill,
  computeWeightedMeterRatePerKwh,
  deriveTariffConfigFromBills,
  resolveActiveRatePerKwh,
} from "./tariff";

export {
  DEFAULT_DEMO_TARIFF,
  EDITABLE_ITEMIZED_TARIFF_TEMPLATE,
  calculateBill,
  computeWeightedMeterRatePerKwh,
  deriveTariffConfigFromBills,
  resolveActiveRatePerKwh,
};

export interface SerializableHotelDataset {
  building: import("@/types").BuildingConfig;
  rooms: import("@/types").RoomRecord[];
  appliances: ApplianceRecord[];
  occupancy: OccupancyRecord[];
  operatingSchedules: OperatingSchedulesFile;
  replacementOptions: import("@/types").ReplacementOption[];
  bills: BillRecord[];
  hourlyConsumption: HourlyConsumptionRecord[];
}

export interface EngineAnalysisResult {
  investigationId: string;
  normalizedBills: NormalizedBillRecord[];
  attribution: AttributionResult | null;
  anomalies: DetectedAnomaly[];
  currentTariffBreakdown: TariffBreakdown;
  reconciliation: ReconciliationSummary | null;
  exhibits: ExhibitMap;
}

/**
 * Pure browser-safe deterministic engine (no fs/path imports).
 * Recomputes normalization, attribution, anomalies, tariff breakdown, and [E#] exhibits
 * for either the reconciled Hotel Demo dataset or an uploaded CSV bill set.
 */
export function runClientInvestigationEngine(params: {
  investigationId?: string;
  bills: BillRecord[];
  tariffConfig?: TariffConfig;
  targetBillLabel?: string;
  hotelContext?: {
    hourlyConsumption: HourlyConsumptionRecord[];
    occupancy: OccupancyRecord[];
    appliances: ApplianceRecord[];
    operatingSchedules: OperatingSchedulesFile;
  };
}): EngineAnalysisResult {
  const { bills, hotelContext, tariffConfig = DEFAULT_DEMO_TARIFF } = params;
  if (bills.length === 0) {
    throw new Error("Cannot run investigation engine with 0 billing records.");
  }
  const investigationId = params.investigationId ?? "inv-hotel-greenstay-2026-08";
  const registry = new ExhibitRegistry(investigationId);

  const normalizedBills = normalizeAllBills(bills);

  for (const b of normalizedBills) {
    registry.register({
      stableKey: `normalized:${b.id}`,
      title: `${b.billLabel} Normalized Daily Consumption`,
      sourceType: "calculation",
      value: b.dailyKwh,
      unit: "kWh/day",
      billLabel: b.billLabel,
      formula: `${b.totalKwh} kWh / ${b.billingDays} days = ${b.dailyKwh} kWh/day`,
      syntheticData: b.syntheticData,
      ...(b.ingestionSource ? { ingestionSource: b.ingestionSource } : {}),
      rawReference: {
        billId: b.id,
        sourceFile: b.sourceFile,
        ...(b.sourceRowNumber !== undefined
          ? { sourceRowNumber: b.sourceRowNumber }
          : {}),
        ...(b.ingestionSource ? { ingestionSource: b.ingestionSource } : {}),
        tariffCategory: b.tariffCategory,
        startDate: b.startDate,
        endDate: b.endDate,
        billingDays: b.billingDays,
        totalKwh: b.totalKwh,
        totalBillInr: b.totalBillInr,
        dailyCostInr: b.dailyCostInr,
      },
    });
  }

  const targetBill = params.targetBillLabel
    ? normalizedBills.find((b) => b.billLabel === params.targetBillLabel) ??
      normalizedBills[normalizedBills.length - 1]
    : normalizedBills[normalizedBills.length - 1];

  const targetIdx = normalizedBills.findIndex((b) => b.id === targetBill.id);
  const previousBill = targetIdx > 0 ? normalizedBills[targetIdx - 1] : undefined;

  const attribution =
    previousBill && targetBill
      ? calculateAttribution(previousBill, targetBill, registry, normalizedBills)
      : null;

  const anomalies = detectAnomalies({
    normalizedBills,
    hourlyRecords: hotelContext?.hourlyConsumption ?? [],
    occupancyRecords: hotelContext?.occupancy ?? [],
    appliances: hotelContext?.appliances ?? [],
    operatingSchedules: hotelContext?.operatingSchedules ?? {
      datasetId: "uploaded-csv",
      syntheticData: true,
      powerModelNote: "No appliance schedule provided in uploaded bill CSV.",
      months: {},
    },
    targetBillLabel: targetBill?.billLabel,
    registry,
  });

  const reconciliation = hotelContext
    ? reconcileHotelDataset({
        bills,
        hourlyRecords: hotelContext.hourlyConsumption,
        appliances: hotelContext.appliances,
        operatingSchedules: hotelContext.operatingSchedules,
      })
    : null;

  const currentTariffBreakdown = calculateBill(
    targetBill.totalKwh,
    targetBill.billingDays,
    tariffConfig
  );

  registry.register({
    stableKey: "bee:buildings-efficiency-guidance",
    title: "BEE Energy Efficiency in Buildings Context",
    sourceType: "bee_guideline",
    value: "6% per 1°C (editable assumption)",
    unit: "%/°C",
    billLabel: targetBill.billLabel,
    syntheticData: false,
    rawReference: {
      sourceUrl: "https://beeindia.gov.in/show_content.php?level=1&lid=5&ls_id=111",
      note: "Bureau of Energy Efficiency (BEE), Ministry of Power, Government of India. Used strictly as contextual guidance; setpoint savings are editable modeling assumptions, not guaranteed reductions.",
    },
  });

  return {
    investigationId,
    normalizedBills,
    attribution,
    anomalies,
    currentTariffBreakdown,
    reconciliation,
    exhibits: registry.toMap(),
  };
}

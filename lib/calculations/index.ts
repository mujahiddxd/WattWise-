import type {
  AttributionResult,
  DetectedAnomaly,
  ExhibitMap,
  NormalizedBillRecord,
  ReconciliationSummary,
  TariffBreakdown,
  TariffConfig,
} from "@/types";
import { detectAnomalies } from "./anomaly-detection";
import { calculateAttribution } from "./attribution";
import { ExhibitRegistry } from "./exhibits";
import { loadHotelDataset, type LoadedHotelDataset } from "./hotel-loader";
import { normalizeAllBills } from "./normalization";
import { reconcileHotelDataset } from "./reconcile";
import { DEFAULT_DEMO_TARIFF, calculateBill } from "./tariff";

export * from "./exhibits";
export * from "./normalization";
export * from "./tariff";
export * from "./appliance-energy";
export * from "./savings";
export * from "./attribution";
export * from "./anomaly-detection";
export * from "./reconcile";
export * from "./hotel-loader";
export * from "./brand-catalog";

export interface HotelInvestigationEngineOutput {
  investigationId: string;
  dataset: LoadedHotelDataset;
  reconciliation: ReconciliationSummary;
  normalizedBills: NormalizedBillRecord[];
  attribution: AttributionResult;
  anomalies: DetectedAnomaly[];
  currentTariffBreakdown: TariffBreakdown;
  exhibits: ExhibitMap;
}

/**
 * Full deterministic Stage 1 Hotel investigation pipeline:
 * load -> reconcile -> normalize -> attribute -> detect anomalies -> tariff -> [E#] exhibits
 */
export function runHotelInvestigationEngine(options?: {
  investigationId?: string;
  tariffConfig?: TariffConfig;
  targetBillLabel?: string;
}): HotelInvestigationEngineOutput {
  const dataset = loadHotelDataset();
  const investigationId = options?.investigationId ?? "inv-hotel-greenstay-2026-08";
  const registry = new ExhibitRegistry(investigationId);

  const reconciliation = reconcileHotelDataset({
    bills: dataset.bills,
    hourlyRecords: dataset.hourlyConsumption,
    appliances: dataset.appliances,
    operatingSchedules: dataset.operatingSchedules,
  });

  const normalizedBills = normalizeAllBills(dataset.bills);

  // Register raw CSV bill rows and normalized daily calculations as permanent [E#] exhibits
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
      rawReference: {
        billId: b.id,
        sourceFile: b.sourceFile,
        startDate: b.startDate,
        endDate: b.endDate,
        billingDays: b.billingDays,
        totalKwh: b.totalKwh,
        totalBillInr: b.totalBillInr,
        dailyCostInr: b.dailyCostInr,
      },
    });
  }

  const targetBill = options?.targetBillLabel
    ? normalizedBills.find((b) => b.billLabel === options.targetBillLabel)
    : normalizedBills[normalizedBills.length - 1];
  if (!targetBill) {
    throw new Error(`Target bill "${options?.targetBillLabel}" not found`);
  }
  const targetIdx = normalizedBills.findIndex((b) => b.id === targetBill.id);
  const previousBill = normalizedBills[targetIdx - 1];
  if (!previousBill) {
    throw new Error(`No previous bill available before "${targetBill.billLabel}"`);
  }

  const attribution = calculateAttribution(previousBill, targetBill, registry);

  const anomalies = detectAnomalies({
    normalizedBills,
    hourlyRecords: dataset.hourlyConsumption,
    occupancyRecords: dataset.occupancy,
    appliances: dataset.appliances,
    operatingSchedules: dataset.operatingSchedules,
    targetBillLabel: targetBill.billLabel,
    registry,
  });

  const tariffConfig = options?.tariffConfig ?? DEFAULT_DEMO_TARIFF;
  const currentTariffBreakdown = calculateBill(
    targetBill.totalKwh,
    targetBill.billingDays,
    tariffConfig
  );

  // Register BEE guidance as a reference exhibit (editable assumption, not a guarantee)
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
    dataset,
    reconciliation,
    normalizedBills,
    attribution,
    anomalies,
    currentTariffBreakdown,
    exhibits: registry.toMap(),
  };
}

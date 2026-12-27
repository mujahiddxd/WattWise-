import type {
  AttributionResult,
  DetectedAnomaly,
  ExhibitMap,
  NormalizedBillRecord,
  ReconciliationSummary,
  TariffBreakdown,
  TariffConfig,
} from "@/types";
import { runClientInvestigationEngine } from "./client-engine";
import { loadHotelDataset, type LoadedHotelDataset } from "./hotel-loader";
import { DEFAULT_DEMO_TARIFF } from "./tariff";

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
export { runClientInvestigationEngine } from "./client-engine";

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
 * load (cached) -> delegate to shared engine -> return full SSR payload.
 */
export function runHotelInvestigationEngine(options?: {
  investigationId?: string;
  tariffConfig?: TariffConfig;
  targetBillLabel?: string;
}): HotelInvestigationEngineOutput {
  const dataset = loadHotelDataset();
  const investigationId = options?.investigationId ?? "inv-hotel-greenstay-2026-08";

  if (options?.targetBillLabel && !dataset.bills.some((b) => b.billLabel === options.targetBillLabel)) {
    throw new Error(`Target bill "${options.targetBillLabel}" not found`);
  }

  const engine = runClientInvestigationEngine({
    investigationId,
    bills: dataset.bills,
    tariffConfig: options?.tariffConfig ?? DEFAULT_DEMO_TARIFF,
    targetBillLabel: options?.targetBillLabel,
    hotelContext: {
      hourlyConsumption: dataset.hourlyConsumption,
      occupancy: dataset.occupancy,
      appliances: dataset.appliances,
      operatingSchedules: dataset.operatingSchedules,
    },
  });

  if (!engine.attribution) {
    throw new Error("Insufficient billing periods for hotel attribution");
  }
  if (!engine.reconciliation) {
    throw new Error("Hotel reconciliation summary missing");
  }

  return {
    investigationId: engine.investigationId,
    dataset,
    reconciliation: engine.reconciliation,
    normalizedBills: engine.normalizedBills,
    attribution: engine.attribution,
    anomalies: engine.anomalies,
    currentTariffBreakdown: engine.currentTariffBreakdown,
    exhibits: engine.exhibits,
  };
}

/**
 * Shared SSR initialData loader for App Router pages.
 */
export function getHotelInitialPageData(): HotelInvestigationEngineOutput {
  return runHotelInvestigationEngine();
}

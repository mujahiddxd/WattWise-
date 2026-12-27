export type BillIngestionSource =
  | "hotel_demo"
  | "csv_upload"
  | "ocr_verified"
  | "manual_entry";

export interface BillRecord {
  id: string;
  billLabel: string;
  startDate: string;
  endDate: string;
  billingDays: number;
  totalKwh: number;
  totalBillInr: number;
  tariffRatePerKwh: number;
  tariffCategory: string;
  syntheticData: boolean;
  sourceFile: string;
  sourceRowNumber?: number;
  ingestionSource?: BillIngestionSource;
  consumerNumber?: string;
  meterId?: string;
  previousReadingKwh?: number;
  currentReadingKwh?: number;
  sanctionedLoadKw?: number;
  maxDemandKw?: number;
  fixedChargeInr?: number;
  electricityDutyInr?: number;
  dueDate?: string;
}

/** Canonical billing record type shared by demo datasets and uploaded CSVs. */
export type BillingRecord = BillRecord;

export interface NormalizedBillRecord extends BillRecord {
  dailyKwh: number;
  dailyCostInr: number;
  effectiveRatePerKwh: number;
  previousBillId?: string;
  kwhChangeFromPrevious?: number;
  kwhPctChangeFromPrevious?: number;
  dailyKwhChangeFromPrevious?: number;
  dailyKwhPctChangeFromPrevious?: number;
  billChangeFromPrevious?: number;
  billPctChangeFromPrevious?: number;
  billingDaysChangeFromPrevious?: number;
}

export interface HourlyConsumptionRecord {
  billLabel: string;
  date: string;
  hour: number;
  kwh: number;
  isOvernight: boolean;
  syntheticData: boolean;
}

export interface TariffConfig {
  mode: "flat_demo" | "itemized";
  /** Flat demo energy rate (INR/kWh) when mode === "flat_demo". */
  flatRatePerKwh: number;
  /** Energy charge per kWh (INR/kWh) when mode === "itemized". */
  energyChargePerKwh: number;
  /** Fixed monthly demand/meter charge (INR per 30-day cycle). */
  fixedChargePerCycleInr: number;
  /** Fuel Adjustment Charge (FAC) per kWh (INR/kWh). */
  fuelAdjustmentChargePerKwh: number;
  /** Electricity duty percentage applied on energy + FAC (+ optional fixed). */
  electricityDutyPercent: number;
  /** Editable utility label — never hardcode as universal Mumbai tariff. */
  tariffLabel: string;
  isEditableAssumption: true;
}

export interface TariffBreakdown {
  mode: TariffConfig["mode"];
  tariffLabel: string;
  billingDays: number;
  totalKwh: number;
  energyChargeInr: number;
  fixedChargeInr: number;
  fuelAdjustmentChargeInr: number;
  electricityDutyInr: number;
  totalBillInr: number;
  effectiveRatePerKwh: number;
  assumptionsNote: string;
}

export interface FullBillHistorySummary {
  totalMonthsCount: number;
  totalDaysCovered: number;
  totalKwhAllBills: number;
  totalBillInrAllBills: number;
  weightedMeterRatePerKwh: number;
  previousMonthsCount: number;
  previousMonthsAvgBillInr: number;
  previousMonthsAvgDailyKwh: number;
  previousMonthsAvgRatePerKwh: number;
  previousMonthsAvgBillingDays: number;
  previousRatePerKwh: number;
  currentRatePerKwh: number;
  currentVsHistoryDailyKwhPct: number;
  currentVsHistoryRatePerKwhDelta: number;
  totalMeteredDiffKwh?: number;
  totalFixedChargeInr?: number;
  totalElectricityDutyInr?: number;
}

export interface AttributionResult {
  previousBillLabel: string;
  currentBillLabel: string;
  previousBillDays: number;
  currentBillDays: number;
  previousTotalKwh: number;
  currentTotalKwh: number;
  previousDailyKwh: number;
  currentDailyKwh: number;
  previousBillInr: number;
  currentBillInr: number;
  totalBillDifferenceInr: number;
  totalBillPctChange: number;
  dailyKwhPctChange: number;
  expectedKwhAtCurrentDays: number;
  extraBillingDays: number;
  billingPeriodImpactKwh: number;
  billingPeriodImpactInr: number;
  usageIncreaseImpactKwh: number;
  usageIncreaseImpactInr: number;
  tariffVarianceImpactInr: number;
  reconciledSumInr: number;
  reconciliationDeltaInr: number;
  isReconciled: boolean;
  fullHistorySummary?: FullBillHistorySummary;
  exhibitIds: {
    previousBill: string;
    currentBill: string;
    billingPeriodImpact: string;
    usageIncreaseImpact: string;
    tariffVarianceImpact: string;
    totalDifference: string;
  };
}

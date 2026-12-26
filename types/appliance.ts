export type ApplianceType =
  | "ac"
  | "fan"
  | "led"
  | "tv"
  | "water_heater"
  | "refrigerator";

export interface ApplianceReplacementRef {
  optionId: string;
  label: string;
}

export type SpecSource = "BEE/Manufacturer Rated Spec" | "Editable Estimate";

export interface BrandCatalogEntry {
  id: string;
  applianceType: ApplianceType;
  brand: string;
  modelSeries: string;
  capacity: string;
  energyRating: string;
  ratedPowerWatts: number;
  assumedDutyCycle: number;
  avgOperatingPowerWatts: number;
  estimatedPriceInr: number;
  specSource: SpecSource;
  sourceReference: string;
}

export interface ApplianceRecord {
  id: string;
  brand: string;
  type: ApplianceType;
  energyRating: string;
  capacity: string;
  avgOperatingPowerWatts: number;
  ratedPowerWatts?: number;
  assumedDutyCycle?: number;
  specSource?: SpecSource;
  isPowerConfigurable: boolean;
  powerAssumptionNote: string;
  zoneId: string;
  zoneType: "room" | "common_area";
  roomNumber?: string;
  floor: number;
  active: boolean;
  replacementOptionIds: string[];
}

export interface ReplacementOption {
  id: string;
  applianceType: ApplianceType;
  brand: string;
  modelLabel: string;
  energyRating: string;
  capacity: string;
  avgOperatingPowerWatts: number;
  estimatedInvestmentInr: number;
  powerAssumptionNote: string;
  syntheticData: true;
  beeContextNote?: string;
}

export interface MonthlyApplianceSchedule {
  applianceId: string;
  /** Average daily operating hours per day in this billing period.
   * Note: for ACs, this represents effective compressor-run hours at avgOperatingPowerWatts,
   * while optional wallClockOnHours tracks thermostat-on duration transparently. */
  dailyOperatingHours: number;
  wallClockOnHours?: number;
  compressorDutyCycle?: number;
  overnightShare: number;
  scheduleNote?: string;
}

export interface OperatingSchedulesFile {
  datasetId: string;
  syntheticData: true;
  powerModelNote: string;
  months: Record<
    string,
    {
      billLabel: string;
      billingDays: number;
      expectedTotalKwh: number;
      schedules: MonthlyApplianceSchedule[];
    }
  >;
}

export interface ApplianceComparisonResult {
  existing: {
    brand: string;
    energyRating: string;
    avgPowerWatts: number;
    dailyHours: number;
    monthlyKwh: number;
    annualKwh: number;
    monthlyCostInr: number;
    annualCostInr: number;
  };
  alternative: {
    optionId: string;
    brand: string;
    modelLabel: string;
    energyRating: string;
    avgPowerWatts: number;
    dailyHours: number;
    monthlyKwh: number;
    annualKwh: number;
    monthlyCostInr: number;
    annualCostInr: number;
    investmentInr: number;
  };
  projectedMonthlyKwhSavings: number;
  projectedAnnualKwhSavings: number;
  projectedMonthlyCostSavingsInr: number;
  projectedAnnualCostSavingsInr: number;
  paybackMonths: number | null;
  recoversInvestment: boolean;
  label: "ESTIMATED_PROJECTION";
  assumptionNote: string;
}

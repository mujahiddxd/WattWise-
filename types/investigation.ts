export type AnomalyType =
  | "extended_billing_period"
  | "elevated_daily_consumption"
  | "overnight_baseload_jump"
  | "unoccupied_ac_operation";

export type AnomalySeverity = "low" | "medium" | "high" | "critical";

export interface DetectedAnomaly {
  id: string;
  type: AnomalyType;
  title: string;
  severity: AnomalySeverity;
  billLabel: string;
  summary: string;
  measuredValue: number;
  baselineValue: number;
  unit: string;
  pctChange: number;
  estimatedImpactKwh?: number;
  estimatedImpactInr?: number;
  affectedRoomNumbers?: string[];
  affectedApplianceIds?: string[];
  evidenceIds: string[];
  /** Indicates whether this anomaly is a primary attribution driver or a sub-finding
   * explaining the ₹6,000 daily-usage increase (never summed on top of total delta). */
  isSubFinding?: boolean;
  parentAttribution?: "billing_period" | "usage_increase";
  investigationNote: string;
  confidenceLabel:
    | "confirmed_from_data"
    | "supported_by_synthetic_records"
    | "requires_inspection";
}

export interface ReconciliationSummary {
  monthResults: Array<{
    billLabel: string;
    billingDays: number;
    billTotalKwh: number;
    hourlyTotalKwh: number;
    applianceScheduleTotalKwh: number;
    billVsHourlyDeltaKwh: number;
    billVsScheduleDeltaKwh: number;
    isReconciled: boolean;
  }>;
  allMonthsReconciled: boolean;
  duplicateApplianceIds: string[];
  invalidDateRanges: string[];
  overlappingPeriods: string[];
}

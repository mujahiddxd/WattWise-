import type {
  ApplianceRecord,
  BillRecord,
  HourlyConsumptionRecord,
  OperatingSchedulesFile,
  ReconciliationSummary,
} from "@/types";
import { calculateApplianceEnergy, validateUniqueAppliances } from "./appliance-energy";
import { roundTo, validateBillingPeriods } from "./normalization";

/**
 * Reconcile monthly bills against hourly meter CSV totals and appliance
 * operating schedules. Tolerance defaults to 0.05 kWh for rounding safety.
 */
export function reconcileHotelDataset(params: {
  bills: BillRecord[];
  hourlyRecords: HourlyConsumptionRecord[];
  appliances: ApplianceRecord[];
  operatingSchedules: OperatingSchedulesFile;
  toleranceKwh?: number;
}): ReconciliationSummary {
  const { bills, hourlyRecords, appliances, operatingSchedules, toleranceKwh = 0.001 } = params;

  const billingValidation = validateBillingPeriods(bills);
  const applianceValidation = validateUniqueAppliances(appliances);
  const appMap = new Map(appliances.map((a) => [a.id, a]));

  const hourlyTotals = new Map<string, number>();
  for (const row of hourlyRecords) {
    hourlyTotals.set(row.billLabel, (hourlyTotals.get(row.billLabel) ?? 0) + row.kwh);
  }

  const monthResults = bills.map((bill) => {
    const hourlyTotalKwh = hourlyTotals.get(bill.billLabel) ?? 0;
    const monthSched = operatingSchedules.months[bill.billLabel];

    let applianceScheduleTotalKwh = 0;
    if (monthSched) {
      for (const s of monthSched.schedules) {
        const app = appMap.get(s.applianceId);
        if (!app) {
          throw new Error(
            `Schedule references unknown applianceId "${s.applianceId}" in ${bill.billLabel}`
          );
        }
        applianceScheduleTotalKwh += calculateApplianceEnergy(
          app.avgOperatingPowerWatts,
          s.dailyOperatingHours,
          bill.billingDays
        );
      }
    }

    const billVsHourlyDeltaKwh = bill.totalKwh - hourlyTotalKwh;
    const billVsScheduleDeltaKwh = bill.totalKwh - applianceScheduleTotalKwh;
    const isReconciled =
      Math.abs(billVsHourlyDeltaKwh) <= toleranceKwh &&
      Math.abs(billVsScheduleDeltaKwh) <= toleranceKwh;

    return {
      billLabel: bill.billLabel,
      billingDays: bill.billingDays,
      billTotalKwh: roundTo(bill.totalKwh, 2),
      hourlyTotalKwh: roundTo(hourlyTotalKwh, 2),
      applianceScheduleTotalKwh: roundTo(applianceScheduleTotalKwh, 2),
      billVsHourlyDeltaKwh: roundTo(billVsHourlyDeltaKwh, 4),
      billVsScheduleDeltaKwh: roundTo(billVsScheduleDeltaKwh, 4),
      isReconciled,
    };
  });

  const allMonthsReconciled =
    monthResults.every((m) => m.isReconciled) &&
    billingValidation.valid &&
    applianceValidation.valid;

  return {
    monthResults,
    allMonthsReconciled,
    duplicateApplianceIds: applianceValidation.duplicateIds,
    invalidDateRanges: billingValidation.invalidDateRanges,
    overlappingPeriods: billingValidation.overlappingPeriods,
  };
}

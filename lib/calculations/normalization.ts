import type { BillRecord, NormalizedBillRecord } from "@/types";

export function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Inclusive calendar day count between two YYYY-MM-DD dates (UTC safe).
 */
export function calculateInclusiveDays(startDate: string, endDate: string): number {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Error(`Invalid billing date range: ${startDate} to ${endDate}`);
  }
  const diffDays = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  if (diffDays <= 0) {
    throw new Error(
      `Billing end date (${endDate}) must be on or after start date (${startDate})`
    );
  }
  return diffDays;
}

/**
 * Safe percentage change calculator.
 * Returns `null` when previous baseline is 0 so callers never emit Infinity/NaN.
 */
export function calculatePercentageChange(
  previous: number,
  current: number,
  decimals = 2
): number | null {
  if (!Number.isFinite(previous) || !Number.isFinite(current)) {
    throw new Error("Percentage change inputs must be finite numbers");
  }
  if (previous === 0) {
    return null;
  }
  return roundTo(((current - previous) / previous) * 100, decimals);
}

/**
 * Daily expenditure helper.
 */
export function calculateDailyCost(totalBillInr: number, billingDays: number): number {
  if (billingDays <= 0) {
    throw new Error("Billing days must be greater than 0");
  }
  if (totalBillInr < 0) {
    throw new Error("Total bill amount cannot be negative");
  }
  return roundTo(totalBillInr / billingDays, 2);
}

export interface BillingValidationResult {
  valid: boolean;
  invalidDateRanges: string[];
  overlappingPeriods: string[];
}

export function validateBillingPeriods(bills: BillRecord[]): BillingValidationResult {
  const invalidDateRanges: string[] = [];
  const overlappingPeriods: string[] = [];

  for (const bill of bills) {
    try {
      const actualDays = calculateInclusiveDays(bill.startDate, bill.endDate);
      if (actualDays !== bill.billingDays) {
        invalidDateRanges.push(
          `${bill.billLabel}: recorded billingDays=${bill.billingDays}, calendar days=${actualDays}`
        );
      }
    } catch (err) {
      invalidDateRanges.push(
        `${bill.billLabel}: ${err instanceof Error ? err.message : "invalid date"}`
      );
    }
    if (bill.totalKwh < 0) {
      invalidDateRanges.push(`${bill.billLabel}: negative totalKwh (${bill.totalKwh})`);
    }
    if (bill.totalBillInr < 0) {
      invalidDateRanges.push(`${bill.billLabel}: negative totalBillInr (${bill.totalBillInr})`);
    }
  }

  const sorted = [...bills].sort((a, b) => a.startDate.localeCompare(b.startDate));
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (curr.startDate <= prev.endDate) {
      overlappingPeriods.push(
        `${prev.billLabel} (${prev.startDate}..${prev.endDate}) overlaps ${curr.billLabel} (${curr.startDate}..${curr.endDate})`
      );
    }
  }

  return {
    valid: invalidDateRanges.length === 0 && overlappingPeriods.length === 0,
    invalidDateRanges,
    overlappingPeriods,
  };
}

/**
 * Normalize a single bill record by billing days and optionally compare against
 * the immediately preceding bill.
 */
export function normalizeConsumption(
  bill: BillRecord,
  previousBill?: BillRecord
): NormalizedBillRecord {
  if (bill.billingDays <= 0) {
    throw new Error(`Invalid billingDays (${bill.billingDays}) for ${bill.billLabel}`);
  }
  if (bill.totalKwh < 0) {
    throw new Error(`Invalid negative totalKwh (${bill.totalKwh}) for ${bill.billLabel}`);
  }

  const dailyKwh = bill.totalKwh / bill.billingDays;
  const dailyCostInr = calculateDailyCost(bill.totalBillInr, bill.billingDays);
  const effectiveRatePerKwh =
    bill.totalKwh > 0 ? roundTo(bill.totalBillInr / bill.totalKwh, 4) : bill.tariffRatePerKwh;

  const base: NormalizedBillRecord = {
    ...bill,
    dailyKwh: roundTo(dailyKwh, 2),
    dailyCostInr,
    effectiveRatePerKwh,
  };

  if (previousBill) {
    const prevDailyKwh = previousBill.totalKwh / previousBill.billingDays;
    base.previousBillId = previousBill.id;
    base.kwhChangeFromPrevious = roundTo(bill.totalKwh - previousBill.totalKwh, 2);
    const kwhPct = calculatePercentageChange(previousBill.totalKwh, bill.totalKwh);
    if (kwhPct !== null) base.kwhPctChangeFromPrevious = kwhPct;

    base.dailyKwhChangeFromPrevious = roundTo(dailyKwh - prevDailyKwh, 2);
    const dailyPct = calculatePercentageChange(prevDailyKwh, dailyKwh);
    if (dailyPct !== null) base.dailyKwhPctChangeFromPrevious = dailyPct;

    base.billChangeFromPrevious = roundTo(bill.totalBillInr - previousBill.totalBillInr, 2);
    const billPct = calculatePercentageChange(previousBill.totalBillInr, bill.totalBillInr);
    if (billPct !== null) base.billPctChangeFromPrevious = billPct;

    base.billingDaysChangeFromPrevious = bill.billingDays - previousBill.billingDays;
  }

  return base;
}

export function normalizeAllBills(bills: BillRecord[]): NormalizedBillRecord[] {
  const sorted = [...bills].sort((a, b) => a.startDate.localeCompare(b.startDate));
  return sorted.map((bill, idx) =>
    normalizeConsumption(bill, idx > 0 ? sorted[idx - 1] : undefined)
  );
}

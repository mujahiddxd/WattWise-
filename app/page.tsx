import { runHotelInvestigationEngine } from "@/lib/calculations";
import { LandingClient } from "@/components/landing/LandingClient";

export const dynamic = "force-dynamic";

export default function LandingPage() {
  const { attribution } = runHotelInvestigationEngine();
  const currentBillInr = attribution.currentBillInr;
  const previousBillInr = currentBillInr - attribution.totalBillDifferenceInr;

  return (
    <LandingClient
      previousBillInr={previousBillInr}
      currentBillInr={currentBillInr}
      totalBillDifferenceInr={attribution.totalBillDifferenceInr}
      previousBillDays={attribution.previousBillDays}
      currentBillDays={attribution.currentBillDays}
      billingPeriodImpactInr={attribution.billingPeriodImpactInr}
      usageIncreaseImpactInr={attribution.usageIncreaseImpactInr}
      dailyKwhPctChange={attribution.dailyKwhPctChange}
    />
  );
}

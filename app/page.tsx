import { runHotelInvestigationEngine } from "@/lib/calculations";
import { buildHotelConservationActions } from "@/lib/recommendations/hotel-actions";
import { LandingClient } from "@/components/landing/LandingClient";

export const dynamic = "force-dynamic";

export default function LandingPage() {
  const { attribution, dataset, normalizedBills, anomalies } =
    runHotelInvestigationEngine();
  const currentBillInr = attribution.currentBillInr;
  const previousBillInr = currentBillInr - attribution.totalBillDifferenceInr;
  const recommendedActions = buildHotelConservationActions({
    appliances: dataset.appliances,
    operatingSchedules: dataset.operatingSchedules,
    occupancy: dataset.occupancy,
    replacementOptions: dataset.replacementOptions,
    normalizedBills,
    anomalies,
  });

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
      recommendedActions={recommendedActions}
    />
  );
}

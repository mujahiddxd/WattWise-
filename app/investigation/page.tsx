import { runHotelInvestigationEngine } from "@/lib/calculations";
import { InvestigationClient } from "@/components/ai-council/InvestigationClient";

export const dynamic = "force-dynamic";

export default function InvestigationPage() {
  const result = runHotelInvestigationEngine();

  return (
    <InvestigationClient
      initialData={{
        investigationId: result.investigationId,
        dataset: result.dataset,
        reconciliation: result.reconciliation,
        normalizedBills: result.normalizedBills,
        attribution: result.attribution,
        anomalies: result.anomalies,
        currentTariffBreakdown: result.currentTariffBreakdown,
        exhibits: result.exhibits,
      }}
    />
  );
}

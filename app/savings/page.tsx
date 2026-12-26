import { runHotelInvestigationEngine } from "@/lib/calculations";
import { SavingsLabClient } from "@/components/simulator/SavingsLabClient";

export const dynamic = "force-dynamic";

export default function SavingsPage() {
  const result = runHotelInvestigationEngine();

  return (
    <SavingsLabClient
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

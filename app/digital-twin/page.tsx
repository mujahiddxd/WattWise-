import { runHotelInvestigationEngine } from "@/lib/calculations";
import { DigitalTwinClient } from "@/components/digital-twin/hotel/DigitalTwinClient";

export const dynamic = "force-dynamic";

export default function DigitalTwinPage() {
  const result = runHotelInvestigationEngine();

  return (
    <DigitalTwinClient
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

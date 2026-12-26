import { Suspense } from "react";
import { runHotelInvestigationEngine } from "@/lib/calculations";
import { DigitalTwinClient } from "@/components/digital-twin/hotel/DigitalTwinClient";

export const dynamic = "force-dynamic";

export default function DigitalTwinPage() {
  const result = runHotelInvestigationEngine();

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas p-8 font-mono text-sm font-bold uppercase">
          Loading 3D Digital Twin...
        </div>
      }
    >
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
    </Suspense>
  );
}

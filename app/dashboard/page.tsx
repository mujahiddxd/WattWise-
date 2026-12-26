import { Suspense } from "react";
import { runHotelInvestigationEngine } from "@/lib/calculations";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const result = runHotelInvestigationEngine();

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas p-8 font-mono text-sm font-bold uppercase">
          Loading forensic ledger...
        </div>
      }
    >
      <DashboardClient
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

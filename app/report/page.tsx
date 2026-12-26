import { runHotelInvestigationEngine } from "@/lib/calculations";
import { AuditReportClient } from "@/components/report/AuditReportClient";

export const dynamic = "force-dynamic";

export default function ReportPage() {
  const result = runHotelInvestigationEngine();

  return (
    <AuditReportClient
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

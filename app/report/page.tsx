import { getHotelInitialPageData } from "@/lib/calculations";
import { AuditReportClient } from "@/components/report/AuditReportClient";

export const dynamic = "force-dynamic";

export default function ReportPage() {
  const initialData = getHotelInitialPageData();

  return <AuditReportClient initialData={initialData} />;
}

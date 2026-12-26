import { getHotelInitialPageData } from "@/lib/calculations";
import { InvestigationClient } from "@/components/ai-council/InvestigationClient";

export const dynamic = "force-dynamic";

export default function InvestigationPage() {
  const initialData = getHotelInitialPageData();

  return <InvestigationClient initialData={initialData} />;
}

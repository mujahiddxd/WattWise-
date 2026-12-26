import { getHotelInitialPageData } from "@/lib/calculations";
import { SavingsLabClient } from "@/components/simulator/SavingsLabClient";

export const dynamic = "force-dynamic";

export default function SavingsPage() {
  const initialData = getHotelInitialPageData();

  return <SavingsLabClient initialData={initialData} />;
}

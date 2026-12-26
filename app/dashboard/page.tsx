import { Suspense } from "react";
import { getHotelInitialPageData } from "@/lib/calculations";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const initialData = getHotelInitialPageData();

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas p-8 font-mono text-sm font-bold uppercase">
          Loading forensic ledger...
        </div>
      }
    >
      <DashboardClient initialData={initialData} />
    </Suspense>
  );
}

import { Suspense } from "react";
import { getHotelInitialPageData } from "@/lib/calculations";
import { DigitalTwinClient } from "@/components/digital-twin/hotel/DigitalTwinClient";

export const dynamic = "force-dynamic";

export default function DigitalTwinPage() {
  const initialData = getHotelInitialPageData();

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas p-8 font-mono text-sm font-bold uppercase">
          Loading 3D Digital Twin...
        </div>
      }
    >
      <DigitalTwinClient initialData={initialData} />
    </Suspense>
  );
}

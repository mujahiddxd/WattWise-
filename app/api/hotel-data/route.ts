import { NextResponse } from "next/server";
import { runHotelInvestigationEngine } from "@/lib/calculations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = runHotelInvestigationEngine();
    return NextResponse.json({
      investigationId: result.investigationId,
      dataset: result.dataset,
      reconciliation: result.reconciliation,
      normalizedBills: result.normalizedBills,
      attribution: result.attribution,
      anomalies: result.anomalies,
      currentTariffBreakdown: result.currentTariffBreakdown,
      exhibits: result.exhibits,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load hotel dataset" },
      { status: 500 }
    );
  }
}

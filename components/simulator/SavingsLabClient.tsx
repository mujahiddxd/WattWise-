"use client";

import { useEffect, useMemo } from "react";
import { TopNav } from "@/components/ui/TopNav";
import { EvidenceDrawer } from "@/components/ui/EvidenceDrawer";
import { ApplianceComparator } from "@/components/comparator/ApplianceComparator";
import { ConservationSimulator } from "./ConservationSimulator";
import { BudgetPlanner } from "./BudgetPlanner";
import { useInvestigationStore } from "@/store/investigationStore";
import { useSimulationStore } from "@/store/simulationStore";
import { buildHotelConservationActions } from "@/lib/recommendations/hotel-actions";
import {
  computeWholeBuildingSimulation,
  type BudgetPlanOption,
} from "@/lib/simulation/hotel-savings-lab";
import { formatInr } from "@/lib/calculations/format";
import type { SerializableHotelDataset } from "@/lib/calculations/client-engine";
import type {
  AttributionResult,
  ConservationAction,
  DetectedAnomaly,
  ExhibitMap,
  NormalizedBillRecord,
  ReconciliationSummary,
  TariffBreakdown,
} from "@/types";

interface SavingsLabClientProps {
  initialData: {
    investigationId: string;
    dataset: SerializableHotelDataset;
    reconciliation: ReconciliationSummary;
    normalizedBills: NormalizedBillRecord[];
    attribution: AttributionResult;
    anomalies: DetectedAnomaly[];
    currentTariffBreakdown: TariffBreakdown;
    exhibits: ExhibitMap;
  };
}

export function SavingsLabClient({ initialData }: SavingsLabClientProps) {
  const hydrateFromServer = useInvestigationStore((s) => s.hydrateFromServer);
  const originalHotelDataset = useInvestigationStore((s) => s.originalHotelDataset);
  const normalizedBills = useInvestigationStore((s) => s.normalizedBills);
  const anomalies = useInvestigationStore((s) => s.anomalies);
  const tariffConfig = useInvestigationStore((s) => s.tariffConfig);
  const appliedActionIds = useInvestigationStore((s) => s.appliedActionIds);
  const toggleAppliedAction = useInvestigationStore((s) => s.toggleAppliedAction);

  const roomOverrides = useSimulationStore((s) => s.roomOverrides);
  const globalControls = useSimulationStore((s) => s.globalControls);
  const beeSetpointPctPerDegree = useSimulationStore((s) => s.beeSetpointPctPerDegree);
  const applyActionOverrides = useSimulationStore((s) => s.applyActionOverrides);
  const clearActionOverrides = useSimulationStore((s) => s.clearActionOverrides);

  useEffect(() => {
    hydrateFromServer(initialData);
  }, [hydrateFromServer, initialData]);

  const dataset = originalHotelDataset ?? initialData.dataset;
  const bills = normalizedBills.length >= 2 ? normalizedBills : initialData.normalizedBills;
  const activeAnoms = anomalies.length > 0 ? anomalies : initialData.anomalies;
  const prevLabel = bills[bills.length - 2]?.billLabel ?? "July 2026";
  const targetLabel = bills[bills.length - 1]?.billLabel ?? "August 2026";
  const ratePerKwh = tariffConfig.mode === "flat_demo" ? tariffConfig.flatRatePerKwh : 10;

  const availableActions = useMemo(
    () =>
      buildHotelConservationActions({
        appliances: dataset.appliances,
        operatingSchedules: dataset.operatingSchedules,
        occupancy: dataset.occupancy,
        replacementOptions: dataset.replacementOptions,
        normalizedBills: bills,
        anomalies: activeAnoms,
        ratePerKwh,
        daysPerMonth: 30,
      }),
    [dataset, bills, activeAnoms, ratePerKwh]
  );

  const simResult = useMemo(
    () =>
      computeWholeBuildingSimulation({
        appliances: dataset.appliances,
        operatingSchedules: dataset.operatingSchedules,
        occupancy: dataset.occupancy,
        replacementOptions: dataset.replacementOptions,
        previousBillLabel: prevLabel,
        targetBillLabel: targetLabel,
        roomOverrides,
        globalControls,
        beeSetpointPctPerDegree,
        ratePerKwh,
        daysPerMonth: 30,
      }),
    [
      dataset,
      prevLabel,
      targetLabel,
      roomOverrides,
      globalControls,
      beeSetpointPctPerDegree,
      ratePerKwh,
    ]
  );

  const handleToggleAction = (action: ConservationAction) => {
    const wasApplied = appliedActionIds.includes(action.id);
    toggleAppliedAction(action.id);
    if (wasApplied) clearActionOverrides(action);
    else applyActionOverrides(action);
  };

  const handleApplyPlan = (plan: BudgetPlanOption) => {
    // Clear actions not in plan, apply all actions in plan without duplicating
    for (const act of availableActions) {
      const shouldBeApplied = plan.actions.some((p) => p.id === act.id);
      const isApplied = appliedActionIds.includes(act.id);
      if (shouldBeApplied && !isApplied) {
        toggleAppliedAction(act.id);
        applyActionOverrides(act);
      } else if (!shouldBeApplied && isApplied) {
        toggleAppliedAction(act.id);
        clearActionOverrides(act);
      }
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <TopNav />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 md:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="border border-[#0A0A0A] bg-[#FACC15] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
              Projected Estimates Only · Not Measured Reductions
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight">
              Savings Lab
            </h1>
          </div>

          <div className="card-brutal flex flex-wrap items-center gap-4 px-4 py-2.5 font-mono text-xs">
            <div>
              <span className="text-[10px] uppercase text-[#404040]">Original (30d)</span>
              <p className="text-base font-bold">{formatInr(simResult.baselineMonthlyCostInr)}</p>
            </div>
            <div className="h-8 w-[2px] bg-[#0A0A0A]" />
            <div>
              <span className="text-[10px] uppercase text-[#404040]">Simulated (30d)</span>
              <p className="text-base font-bold text-[#3B82F6]">
                {formatInr(simResult.simulatedMonthlyCostInr)}
              </p>
            </div>
            <div className="h-8 w-[2px] bg-[#0A0A0A]" />
            <div>
              <span className="text-[10px] uppercase text-[#404040]">Est. Monthly Savings</span>
              <p className="text-base font-bold text-[#22C55E]">
                {formatInr(simResult.projectedMonthlySavingsInr)}/mo
              </p>
            </div>
          </div>
        </div>

        <ApplianceComparator
          appliances={dataset.appliances}
          replacementOptions={dataset.replacementOptions}
          ratePerKwh={ratePerKwh}
        />

        <ConservationSimulator
          simResult={simResult}
          replacementOptions={dataset.replacementOptions}
          availableActions={availableActions}
          appliedActionIds={appliedActionIds}
          onToggleAction={handleToggleAction}
        />

        <BudgetPlanner availableActions={availableActions} onApplyPlan={handleApplyPlan} />
      </main>

      <EvidenceDrawer />
    </div>
  );
}

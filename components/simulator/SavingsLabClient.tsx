"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Building2, Info, Plus, RotateCcw, Upload } from "lucide-react";
import { TopNav } from "@/components/ui/TopNav";
import { EvidenceDrawer } from "@/components/ui/EvidenceDrawer";
import { ApplianceComparator } from "@/components/comparator/ApplianceComparator";
import { AddCustomDeviceModal } from "./AddCustomDeviceModal";
import { ConservationSimulator } from "./ConservationSimulator";
import { BudgetPlanner } from "./BudgetPlanner";
import { useInvestigationStore } from "@/store/investigationStore";
import { useSimulationStore } from "@/store/simulationStore";
import { buildHotelConservationActions } from "@/lib/recommendations/hotel-actions";
import {
  computeWholeBuildingSimulation,
  type BudgetPlanOption,
} from "@/lib/simulation/hotel-savings-lab";
import { resolveActiveBuildingModel } from "@/lib/calculations/active-model";
import {
  resolveActiveRatePerKwh,
  type SerializableHotelDataset,
} from "@/lib/calculations/client-engine";
import { formatInr } from "@/lib/calculations/format";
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
  const [addDeviceOpen, setAddDeviceOpen] = useState(false);

  const hydrateFromServer = useInvestigationStore((s) => s.hydrateFromServer);
  const hydrated = useInvestigationStore((s) => s.hydrated);
  const dataSourceMode = useInvestigationStore((s) => s.dataSourceMode);
  const uploadedFileName = useInvestigationStore((s) => s.uploadedFileName);
  const originalHotelDataset = useInvestigationStore((s) => s.originalHotelDataset);
  const normalizedBills = useInvestigationStore((s) => s.normalizedBills);
  const anomalies = useInvestigationStore((s) => s.anomalies);
  const tariffConfig = useInvestigationStore((s) => s.tariffConfig);
  const currentTariffBreakdown = useInvestigationStore((s) => s.currentTariffBreakdown);
  const appliedActionIds = useInvestigationStore((s) => s.appliedActionIds);
  const toggleAppliedAction = useInvestigationStore((s) => s.toggleAppliedAction);
  const resetToHotelDemo = useInvestigationStore((s) => s.resetToHotelDemo);

  const roomOverrides = useSimulationStore((s) => s.roomOverrides);
  const globalControls = useSimulationStore((s) => s.globalControls);
  const beeSetpointPctPerDegree = useSimulationStore((s) => s.beeSetpointPctPerDegree);
  const customBuilding = useSimulationStore((s) => s.customBuilding);
  const customDevices = useSimulationStore((s) => s.customDevices);
  const applyActionOverrides = useSimulationStore((s) => s.applyActionOverrides);
  const clearActionOverrides = useSimulationStore((s) => s.clearActionOverrides);

  useEffect(() => {
    hydrateFromServer(initialData);
  }, [hydrateFromServer, initialData]);

  const dataset = originalHotelDataset ?? initialData.dataset;
  const bills = hydrated ? normalizedBills : initialData.normalizedBills;
  const activeAnoms = hydrated ? anomalies : initialData.anomalies;
  const activeTariffBreakdown = hydrated
    ? currentTariffBreakdown
    : initialData.currentTariffBreakdown;

  const prevLabel = bills[bills.length - 2]?.billLabel ?? bills[0]?.billLabel ?? "July 2026";
  const latestBill = bills[bills.length - 1];
  const targetLabel = latestBill?.billLabel ?? "August 2026";
  const actualBilledDailyKwh = latestBill?.dailyKwh ?? 0;

  const ratePerKwh = resolveActiveRatePerKwh({
    tariffConfig,
    currentTariffBreakdown: activeTariffBreakdown,
    latestBill,
  });

  const activeModel = useMemo(
    () =>
      resolveActiveBuildingModel({
        dataSourceMode,
        hotelDataset: dataset,
        customBuilding,
        customDevices,
        targetBillLabel: targetLabel,
        actualBilledDailyKwh,
      }),
    [dataSourceMode, dataset, customBuilding, customDevices, targetLabel, actualBilledDailyKwh]
  );

  const availableActions = useMemo(
    () =>
      activeModel
        ? buildHotelConservationActions({
            appliances: activeModel.appliances,
            operatingSchedules: activeModel.operatingSchedules,
            occupancy: activeModel.occupancy,
            replacementOptions: dataset.replacementOptions,
            normalizedBills: bills,
            anomalies: activeAnoms,
            ratePerKwh,
            daysPerMonth: 30,
          })
        : [],
    [activeModel, dataset.replacementOptions, bills, activeAnoms, ratePerKwh]
  );

  const simResult = useMemo(
    () =>
      activeModel
        ? computeWholeBuildingSimulation({
            appliances: activeModel.appliances,
            operatingSchedules: activeModel.operatingSchedules,
            occupancy: activeModel.occupancy,
            replacementOptions: dataset.replacementOptions,
            previousBillLabel: prevLabel,
            targetBillLabel: targetLabel,
            roomOverrides,
            globalControls,
            beeSetpointPctPerDegree,
            ratePerKwh,
            daysPerMonth: 30,
          })
        : null,
    [
      activeModel,
      dataset.replacementOptions,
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

  const isBuildingLevelCsvOnly =
    dataSourceMode === "uploaded_csv" && activeModel === null;

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <TopNav />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 md:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="border border-[#0A0A0A] bg-[#FACC15] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                Projected Estimates Only · Not Measured Reductions
              </span>
              {activeModel?.origin === "uploaded_room_csv" && (
                <span className="border border-[#0A0A0A] bg-[#22C55E] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                  Active Model: Uploaded Room CSV ({activeModel.building.name})
                </span>
              )}
              {activeModel?.origin === "custom_builder" && (
                <span className="border border-[#0A0A0A] bg-[#3B82F6] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                  Active Model: Custom Building ({activeModel.building.name})
                </span>
              )}
              {activeModel?.origin === "custom_devices_only" && (
                <span className="border border-[#0A0A0A] bg-[#22C55E] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                  Active Model: Custom Devices ({customDevices.length})
                </span>
              )}
              {isBuildingLevelCsvOnly && (
                <span className="border border-[#0A0A0A] bg-[#FFF3C4] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                  Building-Level CSV Mode
                </span>
              )}
            </div>
            <h1 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight">
              Savings Lab
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setAddDeviceOpen(true)}
              className="btn-volt inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs"
            >
              <Plus className="h-4 w-4" />
              Add Custom Device{customDevices.length > 0 ? ` (${customDevices.length})` : ""}
            </button>

            {simResult ? (
            <div className="card-brutal flex flex-wrap items-center gap-4 px-4 py-2.5 font-mono text-xs">
              <div>
                <span className="text-[10px] uppercase text-[#404040]">
                  Modelled (30d · ₹{ratePerKwh}/kWh)
                </span>
                <p className="text-base font-bold">
                  {formatInr(simResult.baselineMonthlyCostInr)}
                </p>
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
                <span className="text-[10px] uppercase text-[#404040]">
                  Est. Monthly Savings
                </span>
                <p className="text-base font-bold text-[#22C55E]">
                  {formatInr(simResult.projectedMonthlySavingsInr)}/mo
                </p>
              </div>
            </div>
          ) : (
            latestBill && (
              <div className="card-brutal flex flex-wrap items-center gap-4 px-4 py-2.5 font-mono text-xs">
                <div>
                  <span className="text-[10px] uppercase text-[#404040]">
                    Latest Uploaded Bill ({latestBill.billLabel})
                  </span>
                  <p className="text-base font-bold">
                    {formatInr(latestBill.totalBillInr)}
                  </p>
                </div>
                <div className="h-8 w-[2px] bg-[#0A0A0A]" />
                <div>
                  <span className="text-[10px] uppercase text-[#404040]">Daily Avg</span>
                  <p className="text-base font-bold">{latestBill.dailyKwh} kWh/day</p>
                </div>
                <div className="h-8 w-[2px] bg-[#0A0A0A]" />
                <div>
                  <span className="text-[10px] uppercase text-[#404040]">Active Rate</span>
                  <p className="text-base font-bold">₹{ratePerKwh}/kWh</p>
                </div>
              </div>
            )
          )}
          </div>
        </div>

        {isBuildingLevelCsvOnly ? (
          <section className="card-brutal-hero border-t-[6px] border-t-[#FACC15] bg-white p-6 space-y-4">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-6 w-6 shrink-0 text-[#0A0A0A]" />
              <div className="space-y-1.5">
                <h2 className="font-display text-lg font-bold uppercase tracking-tight">
                  Building-Level CSV Mode — No Room or Appliance Inventory Loaded
                </h2>
                <p className="font-mono text-xs leading-relaxed text-[#404040]">
                  Your uploaded bills ({uploadedFileName ?? "uploaded CSV/OCR"}, latest{" "}
                  <strong>{targetLabel}</strong>: <strong>{actualBilledDailyKwh} kWh/day</strong> at{" "}
                  <strong>₹{ratePerKwh}/kWh</strong>) contain whole-building totals only.
                  WattWise never shows GreenStay Hotel&apos;s 40-room appliances as if they belong
                  to your building.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setAddDeviceOpen(true)}
                className="btn-volt inline-flex items-center gap-2 px-4 py-2.5 text-xs"
              >
                <Plus className="h-4 w-4" />
                Add Custom Device
              </button>
              <Link
                href="/digital-twin?builder=1"
                className="btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase"
              >
                <Building2 className="h-4 w-4" />
                Configure Custom Building
              </Link>
              <Link
                href="/digital-twin?roomCsv=1"
                className="btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase"
              >
                <Upload className="h-4 w-4" />
                Upload Room Submeter CSV
              </Link>
              <button
                type="button"
                onClick={resetToHotelDemo}
                className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to Hotel Demo
              </button>
            </div>
          </section>
        ) : (
          activeModel &&
          simResult && (
            <>
              {activeModel.gapAnalysis && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-[#0A0A0A] bg-[#FFF3C4] px-4 py-2.5 font-mono text-xs shadow-[3px_3px_0px_#0A0A0A]">
                  <div>
                    <strong>
                      {activeModel.building.name} ({targetLabel}):
                    </strong>{" "}
                    Modelled{" "}
                    <strong>
                      {activeModel.gapAnalysis.expectedModelledDailyKwh} kWh/d
                    </strong>{" "}
                    vs Billed{" "}
                    <strong>
                      {activeModel.gapAnalysis.actualBilledDailyKwh} kWh/d
                    </strong>{" "}
                    (
                    {activeModel.gapAnalysis.unexplainedGapDailyKwh >= 0 ? "+" : ""}
                    {activeModel.gapAnalysis.unexplainedGapDailyKwh} kWh/d gap)
                    <p className="mt-0.5 text-[11px] text-[#404040]">
                      {activeModel.gapAnalysis.summaryNote}
                    </p>
                  </div>
                  <Link
                    href="/digital-twin"
                    className="btn-secondary px-3 py-1 text-[10px] uppercase"
                  >
                    Edit in Digital Twin →
                  </Link>
                </div>
              )}

              <ApplianceComparator
                appliances={activeModel.appliances}
                replacementOptions={dataset.replacementOptions}
                ratePerKwh={ratePerKwh}
              />

              <ConservationSimulator
                simResult={simResult}
                appliances={activeModel.appliances}
                replacementOptions={dataset.replacementOptions}
                availableActions={availableActions}
                appliedActionIds={appliedActionIds}
                onToggleAction={handleToggleAction}
              />

              <BudgetPlanner
                availableActions={availableActions}
                onApplyPlan={handleApplyPlan}
              />
            </>
          )
        )}
      </main>

      <AddCustomDeviceModal
        open={addDeviceOpen}
        onClose={() => setAddDeviceOpen(false)}
        rooms={activeModel?.rooms ?? []}
        commonAreas={activeModel?.building.commonAreas ?? []}
        existingApplianceIds={activeModel?.appliances.map((a) => a.id) ?? []}
        ratePerKwh={ratePerKwh}
      />
      <EvidenceDrawer />
    </div>
  );
}

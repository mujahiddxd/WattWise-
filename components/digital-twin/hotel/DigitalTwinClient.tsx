"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Layers,
  Grid,
  Box,
  RotateCcw,
  ThermometerSun,
  Crosshair,
  AlertTriangle,
  Building2,
  Plus,
  Upload,
} from "lucide-react";
import { TopNav } from "@/components/ui/TopNav";
import { EvidenceDrawer } from "@/components/ui/EvidenceDrawer";
import { useInvestigationStore } from "@/store/investigationStore";
import { useSimulationStore } from "@/store/simulationStore";
import { useLanguageStore } from "@/store/languageStore";
import { computeHotelSimulation, ROOM_STATUS_COLORS } from "@/lib/simulation/hotel-sim";
import { mergeCustomDevicesIntoModel } from "@/lib/calculations/brand-catalog";
import { syncCustomBuildingWithBill } from "@/lib/simulation/custom-building";
import { resolveActiveRatePerKwh } from "@/lib/calculations/client-engine";
import { formatInr } from "@/lib/calculations/format";
import { HotelGrid2D } from "@/components/digital-twin/shared/HotelGrid2D";
import { RoomInspectorPanel } from "./RoomInspectorPanel";
import { CustomBuildingModal } from "./CustomBuildingModal";
import { RoomCsvUploadModal } from "./RoomCsvUploadModal";
import { AddCustomDeviceModal } from "@/components/simulator/AddCustomDeviceModal";
import { PROPERTY_TYPE_OPTIONS } from "@/lib/ai/questionnaire-schema";
import type { HotelPageInitialData } from "@/lib/hooks/useActiveInvestigationModel";

const BuildingSimulator3D = dynamic(
  () =>
    import("@/components/digital-twin/shared/BuildingSimulator3D").then(
      (m) => m.BuildingSimulator3D
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[460px] items-center justify-center bg-[#F4F1EA] font-mono text-xs font-bold uppercase">
        Loading 3D Building Simulator...
      </div>
    ),
  }
);

const HotelScene = dynamic(
  () => import("./HotelScene").then((m) => m.HotelScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[580px] items-center justify-center bg-[#F4F1EA] font-mono text-xs font-bold uppercase">
        Loading 3D Architectural Blueprint...
      </div>
    ),
  }
);

interface DigitalTwinClientProps {
  initialData: HotelPageInitialData;
}

export function DigitalTwinClient({ initialData }: DigitalTwinClientProps) {
  const searchParams = useSearchParams();
  const [builderOpen, setBuilderOpen] = useState(false);
  const [roomCsvOpen, setRoomCsvOpen] = useState(false);
  const [addDeviceOpen, setAddDeviceOpen] = useState(false);
  const [simCutPct, setSimCutPct] = useState<number>(0);
  const [selectedEquipIdx, setSelectedEquipIdx] = useState<number[]>([]);
  const lang = useLanguageStore((s) => s.lang);
  const hi = lang === "hi";

  const hydrateFromServer = useInvestigationStore((s) => s.hydrateFromServer);
  const hydrated = useInvestigationStore((s) => s.hydrated);
  const originalHotelDataset = useInvestigationStore((s) => s.originalHotelDataset);
  const normalizedBills = useInvestigationStore((s) => s.normalizedBills);
  const dataSourceMode = useInvestigationStore((s) => s.dataSourceMode);
  const questionnaireAnswers = useInvestigationStore((s) => s.questionnaireAnswers);
  const tariffConfig = useInvestigationStore((s) => s.tariffConfig);
  const currentTariffBreakdown = useInvestigationStore((s) => s.currentTariffBreakdown);

  const selectedFloor = useSimulationStore((s) => s.selectedFloor);
  const explodeFloors = useSimulationStore((s) => s.explodeFloors);
  const selectedRoomNumber = useSimulationStore((s) => s.selectedRoomNumber);
  const heatmapEnabled = useSimulationStore((s) => s.heatmapEnabled);
  const viewMode = useSimulationStore((s) => s.viewMode);
  const cameraResetTick = useSimulationStore((s) => s.cameraResetTick);
  const beeSetpointPctPerDegree = useSimulationStore((s) => s.beeSetpointPctPerDegree);
  const roomOverrides = useSimulationStore((s) => s.roomOverrides);
  const customBuilding = useSimulationStore((s) => s.customBuilding);
  const customDevices = useSimulationStore((s) => s.customDevices);

  const selectFloor = useSimulationStore((s) => s.selectFloor);
  const toggleExplodeFloors = useSimulationStore((s) => s.toggleExplodeFloors);
  const selectRoom = useSimulationStore((s) => s.selectRoom);
  const toggleHeatmap = useSimulationStore((s) => s.toggleHeatmap);
  const setViewMode = useSimulationStore((s) => s.setViewMode);
  const triggerCameraReset = useSimulationStore((s) => s.triggerCameraReset);
  const setCustomBuilding = useSimulationStore((s) => s.setCustomBuilding);
  const resetSimulation = useSimulationStore((s) => s.resetSimulation);

  useEffect(() => {
    hydrateFromServer(initialData);
  }, [hydrateFromServer, initialData]);

  useEffect(() => {
    if (searchParams.get("builder") === "1") {
      setBuilderOpen(true);
    }
    if (searchParams.get("roomCsv") === "1") {
      setRoomCsvOpen(true);
    }
  }, [searchParams]);

  const baseDataset = originalHotelDataset ?? initialData.dataset;
  const activeBills = hydrated ? normalizedBills : initialData.normalizedBills;
  const activeTariffBreakdown = hydrated
    ? currentTariffBreakdown
    : initialData.currentTariffBreakdown;
  const latestBill = activeBills[activeBills.length - 1];
  const targetBillLabel = latestBill?.billLabel ?? "August 2026";
  const actualBilledDailyKwh = latestBill?.dailyKwh ?? 116.67;
  const ratePerKwh = resolveActiveRatePerKwh({
    tariffConfig,
    currentTariffBreakdown: activeTariffBreakdown,
    latestBill,
  });

  const syncedCustomBuilding = useMemo(
    () =>
      customBuilding
        ? syncCustomBuildingWithBill(
            customBuilding,
            actualBilledDailyKwh,
            targetBillLabel
          )
        : null,
    [customBuilding, actualBilledDailyKwh, targetBillLabel]
  );

  const activeBuilding = syncedCustomBuilding?.building ?? baseDataset.building;
  const baseRooms = syncedCustomBuilding?.rooms ?? baseDataset.rooms;
  const baseAppliances = syncedCustomBuilding?.appliances ?? baseDataset.appliances;
  const activeOccupancy = syncedCustomBuilding?.occupancy ?? baseDataset.occupancy;
  const baseSchedules =
    syncedCustomBuilding?.operatingSchedules ?? baseDataset.operatingSchedules;

  const mergedModel = useMemo(
    () =>
      mergeCustomDevicesIntoModel({
        rooms: baseRooms,
        appliances: baseAppliances,
        operatingSchedules: baseSchedules,
        customDevices,
        targetBillLabel,
      }),
    [baseRooms, baseAppliances, baseSchedules, customDevices, targetBillLabel]
  );

  const activeRooms = mergedModel.rooms;
  const activeAppliances = mergedModel.appliances;
  const activeSchedules = mergedModel.operatingSchedules;
  const floorList = Array.from({ length: activeBuilding.floors }, (_, i) => i + 1);
  const showReception = activeBuilding.commonAreas.some((c) => c.areaType === "reception");
  const showKitchen = activeBuilding.commonAreas.some((c) => c.areaType === "kitchen");

  const sim = useMemo(
    () =>
      computeHotelSimulation({
        rooms: activeRooms,
        appliances: activeAppliances,
        occupancy: activeOccupancy,
        operatingSchedules: activeSchedules,
        replacementOptions: baseDataset.replacementOptions,
        targetBillLabel,
        roomOverrides,
        beeSetpointPctPerDegree,
        ratePerKwh,
        daysPerMonth: 30,
      }),
    [
      activeRooms,
      activeAppliances,
      activeOccupancy,
      activeSchedules,
      baseDataset.replacementOptions,
      targetBillLabel,
      roomOverrides,
      beeSetpointPctPerDegree,
      ratePerKwh,
    ]
  );

  const selectedSummary = selectedRoomNumber ? sim.roomMap[selectedRoomNumber] ?? null : null;

  const grid2D = (
    <HotelGrid2D
      roomSummaries={sim.roomSummaries}
      selectedFloor={selectedFloor}
      selectedRoomNumber={selectedRoomNumber}
      heatmapEnabled={heatmapEnabled}
      onSelectRoom={selectRoom}
    />
  );

  if (dataSourceMode === "uploaded_csv" && !customBuilding) {
    const propLabel =
      PROPERTY_TYPE_OPTIONS.find(
        (p) => p.value === questionnaireAnswers?.propertyType
      )?.label ?? "Building";
    const equipList = questionnaireAnswers?.equipmentItems ?? [];
    const equipBonusPct = selectedEquipIdx.length * 4;
    const totalReductionPct = Math.min(35, simCutPct + equipBonusPct);
    const baselineMonthlyInr = latestBill?.totalBillInr ?? Math.round(actualBilledDailyKwh * 30 * ratePerKwh);
    const afterMonthlyInr = Math.round(baselineMonthlyInr * (1 - totalReductionPct / 100));
    const savingsInr = Math.max(0, baselineMonthlyInr - afterMonthlyInr);
    const approxFloors = questionnaireAnswers?.roomCount
      ? Math.max(1, Math.min(6, Math.ceil(questionnaireAnswers.roomCount / 8)))
      : 3;

    const toggleEquip = (idx: number) => {
      setSelectedEquipIdx((prev) =>
        prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
      );
    };

    return (
      <div className="min-h-screen bg-canvas text-ink-primary pb-24">
        <TopNav />
        <main className="mx-auto max-w-7xl space-y-5 px-4 pt-6 pb-28 md:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="rounded-full border border-[#0A0A0A] bg-[#FACC15] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                {hi
                  ? "पथ A · 3D बचत सिम्युलेटर (बिना कमरा सब-मीटर)"
                  : "Path A · What-If 3D Action Simulator (No Room Submeters)"}
              </span>
              <h1 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight">
                {hi
                  ? `आपका ${propLabel} — बचत सिम्युलेटर`
                  : `Your ${propLabel} — Action Simulator`}
              </h1>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setRoomCsvOpen(true)}
                className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs uppercase"
              >
                <Upload className="h-3.5 w-3.5" />
                {hi ? "स्मार्ट कमरा CSV अपलोड करें (पथ B)" : "Upload Smart Room CSV (Path B)"}
              </button>
              <button
                type="button"
                onClick={() => setBuilderOpen(true)}
                className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs uppercase"
              >
                <Building2 className="h-3.5 w-3.5" />
                {hi ? "कमरे सेट करें" : "Configure Rooms"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* 3D Whole-Building Simulator */}
            <div className="card-brutal-hero overflow-hidden lg:col-span-8">
              <BuildingSimulator3D reductionPct={totalReductionPct} floors={approxFloors} />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#0A0A0A] bg-white px-4 py-2.5 font-mono text-xs">
                <div className="flex items-center gap-3">
                  <span>
                    {hi ? "पहले:" : "Before:"} <strong>{formatInr(baselineMonthlyInr)}</strong>
                  </span>
                  <span>→</span>
                  <span className="font-bold text-[#22C55E]">
                    {hi ? "बाद में:" : "After:"} {formatInr(afterMonthlyInr)} (-{totalReductionPct}%)
                  </span>
                </div>
                <span className="font-bold text-[#0A0A0A]">
                  {hi ? "अनुमानित बचत:" : "Est. Saved:"} {formatInr(savingsInr)}{hi ? "/बिल" : "/bill"}
                </span>
              </div>
            </div>

            {/* Action Toggles (Driven by User's Questionnaire & Whole-Building Cuts) */}
            <aside className="card-brutal flex flex-col justify-between bg-white p-5 lg:col-span-4 space-y-4">
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-base font-bold uppercase tracking-tight">
                    {hi ? "बदलाव सिम्युलेट करें" : "Simulate Actions"}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#404040]">
                    {hi
                      ? "नीचे के विकल्प चुनें और देखें कि भवन का लोड लाल (उच्च) से हरा (बचत) कैसे बदलता है।"
                      : "Toggle cuts below to see the whole-building load shift from Peak (Red) to Saved (Green)."}
                  </p>
                  {questionnaireAnswers?.situationDescription && (
                    <p className="mt-2 rounded-lg border border-[#0A0A0A]/25 bg-[#F4F1EA] p-2 font-mono text-[10px] text-[#0A0A0A]">
                      <strong>Your Note:</strong> &ldquo;{questionnaireAnswers.situationDescription}&rdquo;
                    </p>
                  )}
                </div>

                {equipList.length > 0 && (
                  <div className="space-y-2">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                      Your Reported Equipment
                    </p>
                    {equipList.map((eq, idx) => {
                      const active = selectedEquipIdx.includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleEquip(idx)}
                          className={`w-full rounded-xl border-2 border-[#0A0A0A] p-3 text-left text-xs transition-all ${
                            active
                              ? "bg-[#F0FDF4] shadow-[3px_3px_0px_#0A0A0A]"
                              : "bg-[#F4F1EA] hover:bg-white"
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span>Optimize {eq.name}</span>
                            <span className="font-mono text-[#22C55E]">~4% est.</span>
                          </div>
                          <p className="mt-0.5 font-mono text-[10px] text-[#404040]">
                            {eq.count ?? 1}x · trim from {eq.currentDailyHours}h back toward{" "}
                            {eq.previousDailyHours}h/day
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-2">
                  <p className="font-mono text-[10px] font-bold uppercase text-[#404040]">
                    {hi ? "पूरे भवन की दैनिक कटौती" : "Whole-Building Daily Reduction"}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[0, 10, 20].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setSimCutPct(pct)}
                        className={`rounded-full border-2 border-[#0A0A0A] py-2 font-mono text-xs font-bold ${
                          simCutPct === pct
                            ? "bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A]"
                            : "bg-white hover:bg-[#F4F1EA]"
                        }`}
                      >
                        {pct === 0 ? (hi ? "बेसलाइन" : "Baseline") : `-${pct}%`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-[#0A0A0A]/15 pt-3 font-mono text-[11px] text-[#404040]">
                {questionnaireAnswers?.acCount === 0
                  ? hi
                    ? "0 AC दर्ज — AC नियंत्रण छिपाए गए।"
                    : "0 ACs reported — AC controls hidden."
                  : hi
                    ? "केवल पूरे भवन का सिम्युलेशन — कमरा-स्तर अनुमान नहीं।"
                    : "Whole-building simulation only — no room-level guesses."}
              </div>
            </aside>
          </div>
        </main>

        <CustomBuildingModal
          open={builderOpen}
          onClose={() => setBuilderOpen(false)}
          actualBilledDailyKwh={actualBilledDailyKwh}
          targetBillLabel={targetBillLabel}
          replacementOptions={baseDataset.replacementOptions}
        />
        <RoomCsvUploadModal
          open={roomCsvOpen}
          onClose={() => setRoomCsvOpen(false)}
          targetBillLabel={targetBillLabel}
          actualBilledDailyKwh={actualBilledDailyKwh}
          replacementOptions={baseDataset.replacementOptions}
        />
        <EvidenceDrawer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <TopNav />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 md:px-6">
        {/* Header & Live Simulation Strip */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`border border-[#0A0A0A] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                  customBuilding?.originKind === "uploaded_room_csv"
                    ? "bg-[#22C55E] text-[#0A0A0A]"
                    : "bg-[#FACC15] text-[#0A0A0A]"
                }`}
              >
                {customBuilding?.originKind === "uploaded_room_csv"
                  ? hi
                    ? "अपलोड किया गया कमरा सब-मीटर डेटा"
                    : "Uploaded Room Submeter Data"
                  : customBuilding
                    ? hi
                      ? "उपयोगकर्ता द्वारा सेट किया गया मॉडल"
                      : "User-Configured Modelled Estimate"
                    : hi
                      ? "कमरा-स्तर मॉडल अनुमान (सिंथेटिक)"
                      : "Modelled Room-Level Estimates (Synthetic)"}
              </span>
              {dataSourceMode === "uploaded_csv" && !customBuilding && (
                <span className="border border-[#0A0A0A] bg-[#FFF3C4] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                  {hi
                    ? "होटल डेमो 3D संदर्भ — अपना बनाएं →"
                    : "Showing Hotel Demo 3D Reference — Build Yours →"}
                </span>
              )}
            </div>
            <h1 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight">
              {activeBuilding.name} ({activeBuilding.totalRooms} {hi ? "कमरे" : "Rooms"} · {activeBuilding.floors} {hi ? "मंज़िलें" : "Floors"})
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBuilderOpen(true)}
              className="btn-volt inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs"
            >
              <Building2 className="h-4 w-4" />
              {customBuilding && customBuilding.originKind !== "uploaded_room_csv"
                ? hi
                  ? "कस्टम भवन बदलें"
                  : "Edit Custom Building"
                : hi
                  ? "अपना भवन बनाएं"
                  : "Build Your Own Building"}
            </button>
            <button
              type="button"
              onClick={() => setRoomCsvOpen(true)}
              className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs uppercase"
            >
              <Upload className="h-4 w-4" />
              {hi ? "कमरा CSV अपलोड" : "Upload Room CSV"}
            </button>
            <button
              type="button"
              onClick={() => setAddDeviceOpen(true)}
              className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs uppercase"
            >
              <Plus className="h-4 w-4" />
              {hi ? "उपकरण जोड़ें" : "Add Device"}{customDevices.length > 0 ? ` (${customDevices.length})` : ""}
            </button>
            <div className="card-brutal flex items-center gap-4 px-4 py-2 font-mono text-xs">
              <div>
                <span className="text-[10px] uppercase text-[#404040]">
                  {hi ? "अधिक खपत" : "Heat Peaks"}
                </span>
                <p className="font-bold text-[#FF4D4D]">
                  {sim.totals.anomalyRoomCount} {hi ? "कमरे" : "rooms"}
                </p>
              </div>
              <div className="h-7 w-[2px] bg-[#0A0A0A]" />
              <div>
                <span className="text-[10px] uppercase text-[#404040]">
                  {hi ? "अनुमानित मासिक बचत" : "Est. Monthly Savings"}
                </span>
                <p className="font-bold text-[#3B82F6]">
                  {formatInr(sim.totals.monthlySavingsInr)}{hi ? "/माह" : "/mo"}
                </p>
              </div>
              <div className="h-7 w-[2px] bg-[#0A0A0A]" />
              <div>
                <span className="text-[10px] uppercase text-[#404040]">
                  {hi ? "अनुमानित वार्षिक" : "Est. Annual"}
                </span>
                <p className="font-bold text-[#22C55E]">
                  {formatInr(sim.totals.annualSavingsInr)}{hi ? "/वर्ष" : "/yr"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Unexplained Load Gap Banner when using Custom Building */}
        {syncedCustomBuilding && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-[#0A0A0A] bg-[#FFF3C4] px-4 py-2.5 font-mono text-xs shadow-[3px_3px_0px_#0A0A0A]">
            <div>
              {hi ? (
                <>
                  <strong>अनुमानित बनाम वास्तविक अंतर ({targetBillLabel}):</strong> मॉडल अनुमान{" "}
                  <strong>{syncedCustomBuilding.gapAnalysis.expectedModelledDailyKwh} kWh/दिन</strong>{" "}
                  बनाम असली बिल{" "}
                  <strong>{syncedCustomBuilding.gapAnalysis.actualBilledDailyKwh} kWh/दिन</strong>{" "}
                  <span className="font-bold">
                    ({syncedCustomBuilding.gapAnalysis.unexplainedGapDailyKwh >= 0 ? "+" : ""}
                    {syncedCustomBuilding.gapAnalysis.unexplainedGapDailyKwh} kWh/दिन अस्पष्ट)
                  </span>
                </>
              ) : (
                <>
                  <strong>Expected vs Actual Gap ({targetBillLabel}):</strong> Modelled{" "}
                  <strong>{syncedCustomBuilding.gapAnalysis.expectedModelledDailyKwh} kWh/d</strong> vs Actual
                  Bill <strong>{syncedCustomBuilding.gapAnalysis.actualBilledDailyKwh} kWh/d</strong>{" "}
                  <span className="font-bold">
                    ({syncedCustomBuilding.gapAnalysis.unexplainedGapDailyKwh >= 0 ? "+" : ""}
                    {syncedCustomBuilding.gapAnalysis.unexplainedGapDailyKwh} kWh/d unexplained)
                  </span>
                </>
              )}
              <p className="mt-0.5 text-[11px] text-[#404040]">
                {hi
                  ? syncedCustomBuilding.gapAnalysis.unexplainedGapDailyKwh < 0
                    ? `आपका असली बिल अनुमान से ${Math.abs(syncedCustomBuilding.gapAnalysis.unexplainedGapDailyKwh)} kWh/दिन कम है — AC चलने के घंटे या उपस्थिति घटाकर मिलान करें।`
                    : `आपका असली बिल अनुमान से ${syncedCustomBuilding.gapAnalysis.unexplainedGapDailyKwh} kWh/दिन अधिक है — अतिरिक्त उपकरण, लंबे घंटे या स्टैंडबाय लोड जांचें।`
                  : syncedCustomBuilding.gapAnalysis.summaryNote}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCustomBuilding(null)}
              className="btn-secondary px-3 py-1 text-[10px] uppercase"
            >
              {hi ? "डेमो होटल वापस लाएं" : "Restore Demo Hotel"}
            </button>
          </div>
        )}

        {/* Viewport Controls Bar */}
        <div className="card-brutal flex flex-wrap items-center justify-between gap-3 bg-white p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[10px] font-bold uppercase text-[#404040]">
              {hi ? "मंज़िल:" : "Floor:"}
            </span>
            <button
              type="button"
              onClick={() => selectFloor(null)}
              className={`border-2 border-[#0A0A0A] px-2.5 py-1 font-mono text-xs font-bold uppercase ${
                selectedFloor === null ? "bg-[#FACC15]" : "bg-white hover:bg-[#F4F1EA]"
              }`}
            >
              {hi ? "सभी" : "All"}
            </button>
            {floorList.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => selectFloor(f)}
                className={`border-2 border-[#0A0A0A] px-2.5 py-1 font-mono text-xs font-bold ${
                  selectedFloor === f ? "bg-[#FACC15]" : "bg-white hover:bg-[#F4F1EA]"
                }`}
              >
                F{f}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!customBuilding && (
              <button
                type="button"
                onClick={() => selectRoom("204")}
                className="btn-volt inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
              >
                <Crosshair className="h-3.5 w-3.5" />
                {hi ? "कमरा 204 जांचें" : "Inspect Room 204"}
              </button>
            )}
            {viewMode === "3d" && (
              <>
                <button
                  type="button"
                  onClick={toggleExplodeFloors}
                  className={`border-2 border-[#0A0A0A] px-2.5 py-1.5 inline-flex items-center gap-1 font-mono text-xs font-bold uppercase ${
                    explodeFloors ? "bg-[#3B82F6] text-white" : "bg-white hover:bg-[#F4F1EA]"
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  {hi ? "मंज़िलें खोलें" : "Explode"}
                </button>
                <button
                  type="button"
                  onClick={toggleHeatmap}
                  className={`border-2 border-[#0A0A0A] px-2.5 py-1.5 inline-flex items-center gap-1 font-mono text-xs font-bold uppercase ${
                    heatmapEnabled ? "bg-[#22C55E] text-[#0A0A0A]" : "bg-white hover:bg-[#F4F1EA]"
                  }`}
                >
                  <ThermometerSun className="h-3.5 w-3.5" />
                  {hi ? "हीटमैप" : "Heatmap"}
                </button>
              </>
            )}
            <div className="flex border-2 border-[#0A0A0A]">
              <button
                type="button"
                onClick={() => setViewMode("3d")}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 font-mono text-xs font-bold uppercase ${
                  viewMode === "3d" ? "bg-[#0A0A0A] text-[#FACC15]" : "bg-white"
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                3D
              </button>
              <button
                type="button"
                onClick={() => setViewMode("2d")}
                className={`inline-flex items-center gap-1 border-l-2 border-[#0A0A0A] px-2.5 py-1.5 font-mono text-xs font-bold uppercase ${
                  viewMode === "2d" ? "bg-[#0A0A0A] text-[#FACC15]" : "bg-white"
                }`}
              >
                <Grid className="h-3.5 w-3.5" />
                2D
              </button>
            </div>
            {viewMode === "3d" && (
              <button
                type="button"
                onClick={triggerCameraReset}
                className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs uppercase"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {hi ? "व्यू रीसेट" : "Reset View"}
              </button>
            )}
            {Object.keys(roomOverrides).length > 0 && (
              <button
                type="button"
                onClick={resetSimulation}
                className="btn-destructive inline-flex items-center gap-1 px-2.5 py-1.5 text-xs uppercase"
              >
                {hi ? "सिम रीसेट" : "Reset Sim"}
              </button>
            )}
          </div>
        </div>

        {/* Main Split: 3D/2D Viewport + Right Inspection Panel */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="card-brutal-hero overflow-hidden lg:col-span-8">
            {viewMode === "3d" ? (
              <div key="twin-3d">
                <HotelScene
                  roomSummaries={sim.roomSummaries}
                  selectedFloor={selectedFloor}
                  explodeFloors={explodeFloors}
                  selectedRoomNumber={selectedRoomNumber}
                  heatmapEnabled={heatmapEnabled}
                  cameraResetTick={cameraResetTick}
                  showReception={showReception}
                  showKitchen={showKitchen}
                  onSelectRoom={selectRoom}
                  fallback2D={grid2D}
                />
              </div>
            ) : (
              <div key="twin-2d">{grid2D}</div>
            )}

            {/* Legend strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#0A0A0A] bg-white px-4 py-2 font-mono text-[10px] font-bold uppercase">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span style={{ backgroundColor: ROOM_STATUS_COLORS.normal }} className="h-3 w-3 rounded-full border border-[#0A0A0A]" />
                  {hi ? "कम खपत" : "Low Usage"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span style={{ backgroundColor: ROOM_STATUS_COLORS.elevated }} className="h-3 w-3 rounded-full border border-[#0A0A0A]" />
                  {hi ? "मध्यम खपत" : "Moderate Usage"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span style={{ backgroundColor: ROOM_STATUS_COLORS.anomaly }} className="h-3 w-3 rounded-full border border-[#0A0A0A]" />
                  {hi ? "उच्च खपत (हीट पीक)" : "High Usage (Heat Peak)"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span style={{ backgroundColor: ROOM_STATUS_COLORS.reduced }} className="h-3 w-3 rounded-full border border-[#0A0A0A]" />
                  {hi ? "सिम्युलेटेड बचत" : "Simulated Reduction"}
                </span>
              </div>
              {viewMode === "3d" && (
                <span className="inline-flex items-center gap-1 text-[#404040]">
                  <AlertTriangle className="h-3 w-3" />
                  {hi ? "घुमाने के लिए खींचें · ज़ूम के लिए स्क्रॉल करें" : "Drag to rotate · Scroll to zoom"}
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-4">
            <RoomInspectorPanel
              summary={selectedSummary}
              selectedZone={
                selectedRoomNumber === "RECEPTION" || selectedRoomNumber === "KITCHEN"
                  ? selectedRoomNumber
                  : null
              }
              replacementOptions={baseDataset.replacementOptions}
              beeSetpointPctPerDegree={beeSetpointPctPerDegree}
              onClose={() => selectRoom(null)}
            />
          </div>
        </div>
      </main>

      <CustomBuildingModal
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        actualBilledDailyKwh={actualBilledDailyKwh}
        targetBillLabel={targetBillLabel}
        replacementOptions={baseDataset.replacementOptions}
      />
      <RoomCsvUploadModal
        open={roomCsvOpen}
        onClose={() => setRoomCsvOpen(false)}
        targetBillLabel={targetBillLabel}
        actualBilledDailyKwh={actualBilledDailyKwh}
        replacementOptions={baseDataset.replacementOptions}
      />
      <AddCustomDeviceModal
        open={addDeviceOpen}
        onClose={() => setAddDeviceOpen(false)}
        rooms={baseRooms}
        commonAreas={activeBuilding.commonAreas}
        existingApplianceIds={baseAppliances.map((a) => a.id)}
        ratePerKwh={ratePerKwh}
      />
      <EvidenceDrawer />
    </div>
  );
}

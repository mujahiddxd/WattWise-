"use client";

import { useMemo, useState } from "react";
import { Building2, X, AlertTriangle, CheckCircle2, RotateCcw } from "lucide-react";
import { generateCustomHotelDataset } from "@/lib/simulation/custom-building";
import { useSimulationStore } from "@/store/simulationStore";
import { useModalBehavior } from "@/lib/hooks/useModalBehavior";
import type { ReplacementOption } from "@/types";

interface CustomBuildingModalProps {
  open: boolean;
  onClose: () => void;
  actualBilledDailyKwh: number;
  targetBillLabel: string;
  replacementOptions: ReplacementOption[];
}

export function CustomBuildingModal({
  open,
  onClose,
  actualBilledDailyKwh,
  targetBillLabel,
  replacementOptions,
}: CustomBuildingModalProps) {
  const customBuilding = useSimulationStore((s) => s.customBuilding);
  const setCustomBuilding = useSimulationStore((s) => s.setCustomBuilding);

  const [name, setName] = useState("Sunrise Residency");
  const [floors, setFloors] = useState(3);
  const [roomsPerFloor, setRoomsPerFloor] = useState(6);
  const [acCoverage, setAcCoverage] = useState<"all" | "lower_half" | "none">("all");
  const [hasWaterHeaters, setHasWaterHeaters] = useState(true);
  const [hasReception, setHasReception] = useState(true);
  const [hasKitchen, setHasKitchen] = useState(true);
  const [assumedOccupancyPct, setAssumedOccupancyPct] = useState(70);
  const [assumedAcHoursPerDay, setAssumedAcHoursPerDay] = useState(3);
  const [assumedFanHoursPerDay, setAssumedFanHoursPerDay] = useState(8);

  const preview = useMemo(
    () =>
      generateCustomHotelDataset(
        {
          name,
          floors,
          roomsPerFloor,
          acCoverage,
          hasWaterHeaters,
          hasReception,
          hasKitchen,
          assumedOccupancyPct,
          assumedAcHoursPerDay,
          assumedFanHoursPerDay,
          actualBilledDailyKwh,
          targetBillLabel,
        },
        replacementOptions
      ),
    [
      name,
      floors,
      roomsPerFloor,
      acCoverage,
      hasWaterHeaters,
      hasReception,
      hasKitchen,
      assumedOccupancyPct,
      assumedAcHoursPerDay,
      assumedFanHoursPerDay,
      actualBilledDailyKwh,
      targetBillLabel,
      replacementOptions,
    ]
  );

  useModalBehavior(open, onClose);

  if (!open) return null;

  const handleGenerate = () => {
    setCustomBuilding(preview);
    onClose();
  };

  const handleRestoreDemo = () => {
    setCustomBuilding(null);
    onClose();
  };

  const { gapAnalysis } = preview;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Build Your Own 3D Building"
    >
      <div
        className="card-brutal-hero flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden bg-[#F4F1EA]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            <h2 className="font-display text-base font-bold uppercase tracking-tight">
              Build Your Own 3D Building
            </h2>
          </div>
          <button type="button" onClick={onClose} className="btn-secondary p-1" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="border-2 border-[#0A0A0A] bg-[#FFF3C4] p-3 font-mono text-[11px]">
            <strong>Honest Model Notice:</strong> Generates a{" "}
            <strong>USER-CONFIGURED MODELLED ESTIMATE</strong> (not measured submeter data).
            Compares your expected building load against your actual utility bill to reveal any{" "}
            <strong>Unexplained Load Gap</strong>.
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="card-brutal p-3 bg-white sm:col-span-2">
              <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                Building Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full border-2 border-[#0A0A0A] px-2.5 py-1.5 font-mono text-sm font-bold"
                placeholder="e.g. Sunrise Residency"
              />
            </div>

            <div className="card-brutal p-3 bg-white">
              <div className="flex justify-between font-mono text-[11px] font-bold">
                <span>Floors</span>
                <span>{floors}</span>
              </div>
              <input
                type="range"
                min={1}
                max={8}
                step={1}
                value={floors}
                onChange={(e) => setFloors(Number(e.target.value))}
                className="mt-2 w-full accent-[#3B82F6]"
              />
            </div>

            <div className="card-brutal p-3 bg-white">
              <div className="flex justify-between font-mono text-[11px] font-bold">
                <span>Rooms per Floor</span>
                <span>{roomsPerFloor}</span>
              </div>
              <input
                type="range"
                min={2}
                max={10}
                step={1}
                value={roomsPerFloor}
                onChange={(e) => setRoomsPerFloor(Number(e.target.value))}
                className="mt-2 w-full accent-[#3B82F6]"
              />
            </div>

            <div className="card-brutal p-3 bg-white">
              <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                AC Coverage
              </label>
              <select
                value={acCoverage}
                onChange={(e) => setAcCoverage(e.target.value as "all" | "lower_half" | "none")}
                className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2 py-1.5 font-mono text-xs font-bold"
              >
                <option value="all">All Floors have AC</option>
                <option value="lower_half">Lower Half Floors have AC</option>
                <option value="none">No AC (Fan-cooled only)</option>
              </select>
            </div>

            <div className="card-brutal p-3 bg-white flex flex-col justify-center gap-1.5 font-mono text-xs">
              <label className="inline-flex items-center gap-2 font-bold">
                <input
                  type="checkbox"
                  checked={hasWaterHeaters}
                  onChange={(e) => setHasWaterHeaters(e.target.checked)}
                />
                Water Heaters in Rooms
              </label>
              <div className="flex gap-4">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={hasReception}
                    onChange={(e) => setHasReception(e.target.checked)}
                  />
                  Reception
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={hasKitchen}
                    onChange={(e) => setHasKitchen(e.target.checked)}
                  />
                  Kitchen
                </label>
              </div>
            </div>

            <div className="card-brutal p-3 bg-white">
              <div className="flex justify-between font-mono text-[11px] font-bold">
                <span>Typical Occupancy</span>
                <span>{assumedOccupancyPct}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                step={5}
                value={assumedOccupancyPct}
                onChange={(e) => setAssumedOccupancyPct(Number(e.target.value))}
                className="mt-2 w-full accent-[#22C55E]"
              />
            </div>

            <div className="card-brutal p-3 bg-white">
              <div className="flex justify-between font-mono text-[11px] font-bold">
                <span>Assumed AC Hrs/Day</span>
                <span>{assumedAcHoursPerDay} hrs</span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={0.5}
                value={assumedAcHoursPerDay}
                onChange={(e) => setAssumedAcHoursPerDay(Number(e.target.value))}
                className="mt-2 w-full accent-[#FB923C]"
              />
            </div>
          </div>

          {/* Live Expected vs Actual Bill Gap Readout */}
          <div
            className={`card-brutal p-4 border-t-[6px] ${
              gapAnalysis.gapStatus === "higher_than_expected"
                ? "border-t-[#FF4D4D] bg-white"
                : gapAnalysis.gapStatus === "aligned"
                  ? "border-t-[#22C55E] bg-white"
                  : "border-t-[#3B82F6] bg-white"
            }`}
          >
            <div className="flex items-center gap-2 font-display text-xs font-bold uppercase">
              {gapAnalysis.gapStatus === "higher_than_expected" ? (
                <AlertTriangle className="h-4 w-4 text-[#FF4D4D]" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
              )}
              Expected vs Actual Bill Gap ({floors * roomsPerFloor} Rooms · {preview.appliances.length} Appliances)
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-xs">
              <div className="border border-[#0A0A0A] bg-[#F4F1EA] p-2">
                <p className="text-[9px] uppercase text-[#404040]">Expected Modelled</p>
                <p className="font-bold">{gapAnalysis.expectedModelledDailyKwh} kWh/d</p>
              </div>
              <div className="border border-[#0A0A0A] bg-[#F4F1EA] p-2">
                <p className="text-[9px] uppercase text-[#404040]">Actual Billed</p>
                <p className="font-bold">{gapAnalysis.actualBilledDailyKwh} kWh/d</p>
              </div>
              <div className="border border-[#0A0A0A] bg-[#FFF3C4] p-2">
                <p className="text-[9px] uppercase text-[#404040]">Unexplained Gap</p>
                <p className="font-bold">
                  {gapAnalysis.unexplainedGapDailyKwh >= 0 ? "+" : ""}
                  {gapAnalysis.unexplainedGapDailyKwh} kWh/d
                </p>
              </div>
            </div>
            <p className="mt-2 font-mono text-[11px] text-[#404040]">{gapAnalysis.summaryNote}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-[3px] border-[#0A0A0A] bg-white px-5 py-3">
          <div>
            {customBuilding && (
              <button
                type="button"
                onClick={handleRestoreDemo}
                className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore GreenStay Demo
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn-secondary px-4 py-2 text-xs uppercase">
              Cancel
            </button>
            <button type="button" onClick={handleGenerate} className="btn-volt px-5 py-2 text-xs">
              Generate 3D Building
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

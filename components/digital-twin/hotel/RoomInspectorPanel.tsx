"use client";

import { Power, X, Thermometer, Wind, Zap, RotateCcw } from "lucide-react";
import { ROOM_STATUS_COLORS, type SimulatedRoomSummary } from "@/lib/simulation/hotel-sim";
import { useSimulationStore } from "@/store/simulationStore";
import { formatInr } from "@/lib/calculations/format";
import type { ReplacementOption } from "@/types";

interface RoomInspectorPanelProps {
  summary: SimulatedRoomSummary | null;
  replacementOptions: ReplacementOption[];
  beeSetpointPctPerDegree: number;
  onClose: () => void;
}

export function RoomInspectorPanel({
  summary,
  replacementOptions,
  beeSetpointPctPerDegree,
  onClose,
}: RoomInspectorPanelProps) {
  const roomOverrides = useSimulationStore((s) => s.roomOverrides);
  const setRoomAcShutdown = useSimulationStore((s) => s.setRoomAcShutdown);
  const setRoomAcHours = useSimulationStore((s) => s.setRoomAcHours);
  const setRoomSetpointDelta = useSimulationStore((s) => s.setRoomSetpointDelta);
  const setRoomAcOption = useSimulationStore((s) => s.setRoomAcOption);
  const setRoomFanOption = useSimulationStore((s) => s.setRoomFanOption);

  if (!summary) {
    return (
      <aside className="card-brutal flex h-full flex-col justify-center bg-white p-6 text-center">
        <p className="font-display text-sm font-bold uppercase tracking-tight">
          Select a Room to Inspect
        </p>
        <p className="mt-2 font-mono text-xs text-[#404040]">
          Click any of the 40 room blocks in 3D/2D — try{" "}
          <span className="font-bold text-[#FF4D4D]">Room 204</span> (unoccupied room with active AC).
        </p>
      </aside>
    );
  }

  const { room } = summary;
  const override = roomOverrides[room.roomNumber] ?? {};
  const acOptions = replacementOptions.filter((o) => o.applianceType === "ac");
  const fanOptions = replacementOptions.filter((o) => o.applianceType === "fan");
  const isAcShutdown = Boolean(override.acShutdown) || summary.simulatedAcHours === 0;

  return (
    <aside className="card-brutal flex flex-col overflow-hidden bg-white">
      <div
        style={{ backgroundColor: ROOM_STATUS_COLORS[summary.status] }}
        className="flex items-center justify-between border-b-2 border-[#0A0A0A] px-4 py-3"
      >
        <div>
          <p className="font-mono text-[10px] font-bold uppercase text-[#0A0A0A]">
            Floor {room.floor} · {room.hasAC ? "AC Deluxe" : "Standard Non-AC"}
          </p>
          <h2 className="font-display text-xl font-bold uppercase tracking-tight text-[#0A0A0A]">
            Room {room.roomNumber}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="btn-secondary p-1.5"
          aria-label="Close room inspector"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 p-4">
        {/* Status & Occupancy */}
        <div className="grid grid-cols-2 gap-2.5 font-mono text-xs">
          <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-2.5">
            <p className="text-[10px] font-bold uppercase text-[#404040]">Occupancy</p>
            <p className="mt-0.5 font-bold uppercase">
              {summary.occupied ? "Occupied" : "Unoccupied"}
            </p>
          </div>
          <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-2.5">
            <p className="text-[10px] font-bold uppercase text-[#404040]">Status</p>
            <p className="mt-0.5 text-[11px] font-bold">{summary.statusLabel}</p>
          </div>
        </div>

        {/* Baseline vs Simulated Daily kWh */}
        <div className="grid grid-cols-2 gap-2.5 border-2 border-[#0A0A0A] bg-[#0A0A0A] p-3 text-white">
          <div>
            <p className="font-mono text-[10px] uppercase text-white/70">Baseline / Day</p>
            <p className="tabular-nums-mono text-lg font-bold">{summary.baselineDailyKwh} kWh</p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase text-[#FACC15]">Simulated / Day</p>
            <p className="tabular-nums-mono text-lg font-bold text-[#FACC15]">
              {summary.simulatedDailyKwh} kWh
            </p>
          </div>
          {summary.dailySavingsKwh > 0 && (
            <div className="col-span-2 border-t border-white/20 pt-2 font-mono text-xs text-[#22C55E]">
              Est. Savings: <strong>{summary.dailySavingsKwh} kWh/day</strong> ·{" "}
              <strong>{formatInr(summary.monthlySavingsInr)}/mo</strong> (projection)
            </div>
          )}
        </div>

        {/* AC Controls */}
        {summary.acAppliance ? (
          <div className="space-y-3 border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase">
                <Zap className="h-3.5 w-3.5" />
                AC · {summary.acAppliance.brand} ({summary.acAppliance.energyRating},{" "}
                {summary.acAppliance.capacity})
              </div>
              <span className="font-mono text-[10px] text-[#404040]">
                {summary.acAppliance.avgOperatingPowerWatts}W
              </span>
            </div>

            {summary.wallClockOnHours > 0 && (
              <p className="font-mono text-[10px] text-[#404040]">
                Modelled wall-clock ON: ~{summary.wallClockOnHours} hrs/day ({summary.baselineAcHours} effective compressor hrs)
              </p>
            )}

            <button
              type="button"
              onClick={() => setRoomAcShutdown(room.roomNumber, !isAcShutdown)}
              className={`w-full inline-flex items-center justify-center gap-2 border-2 border-[#0A0A0A] px-3 py-2 font-display text-xs font-bold uppercase shadow-[3px_3px_0px_#0A0A0A] transition-all ${
                isAcShutdown ? "bg-[#22C55E] text-[#0A0A0A]" : "bg-[#FF4D4D] text-[#0A0A0A]"
              }`}
            >
              <Power className="h-4 w-4" />
              {isAcShutdown ? "AC Shut Down (Restore AC)" : "Simulate AC Shutdown"}
            </button>

            <div>
              <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                <span>AC Compressor Hrs / Day</span>
                <span>{summary.simulatedAcHours} hrs</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={0.5}
                value={summary.simulatedAcHours}
                onChange={(e) => setRoomAcHours(room.roomNumber, Number(e.target.value))}
                className="mt-1.5 w-full accent-[#3B82F6]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                <span className="inline-flex items-center gap-1">
                  <Thermometer className="h-3.5 w-3.5" />
                  Setpoint Shift (°C warmer)
                </span>
                <span>
                  {summary.setpointDeltaC >= 0 ? "+" : ""}
                  {summary.setpointDeltaC}°C
                </span>
              </div>
              <input
                type="range"
                min={-2}
                max={4}
                step={1}
                value={summary.setpointDeltaC}
                onChange={(e) => setRoomSetpointDelta(room.roomNumber, Number(e.target.value))}
                className="mt-1.5 w-full accent-[#FACC15]"
              />
              <p className="mt-0.5 font-mono text-[10px] text-[#404040]">
                BEE guidance: ~{beeSetpointPctPerDegree}% cooling reduction per +1°C toward 24°C (editable assumption).
              </p>
            </div>

            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                Quick Compare AC Replacement
              </label>
              <select
                value={override.acOptionId ?? ""}
                onChange={(e) =>
                  setRoomAcOption(room.roomNumber, e.target.value || undefined)
                }
                className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2 py-1.5 font-mono text-xs font-bold"
              >
                <option value="">Existing {summary.acAppliance.brand} {summary.acAppliance.energyRating} ({summary.acAppliance.avgOperatingPowerWatts}W)</option>
                {acOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.brand} {opt.energyRating} ({opt.avgOperatingPowerWatts}W)
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3 font-mono text-xs text-[#404040]">
            Non-AC room — fan, LEDs, and TV only.
          </div>
        )}

        {/* Fan quick swap */}
        {summary.fanAppliance && fanOptions.length > 0 && (
          <div className="border-2 border-[#0A0A0A] bg-white p-3">
            <label className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#404040]">
              <Wind className="h-3.5 w-3.5" />
              Ceiling Fan Upgrade
            </label>
            <select
              value={override.fanOptionId ?? ""}
              onChange={(e) =>
                setRoomFanOption(room.roomNumber, e.target.value || undefined)
              }
              className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2 py-1.5 font-mono text-xs font-bold"
            >
              <option value="">Existing {summary.fanAppliance.brand} ({summary.fanAppliance.avgOperatingPowerWatts}W)</option>
              {fanOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.brand} {opt.energyRating} ({opt.avgOperatingPowerWatts}W)
                </option>
              ))}
            </select>
          </div>
        )}

        {summary.isModified && (
          <button
            type="button"
            onClick={() => {
              setRoomAcShutdown(room.roomNumber, false);
              setRoomAcHours(room.roomNumber, summary.baselineAcHours);
              setRoomSetpointDelta(room.roomNumber, 0);
              setRoomAcOption(room.roomNumber, undefined);
              setRoomFanOption(room.roomNumber, undefined);
            }}
            className="btn-secondary w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs uppercase"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Room {room.roomNumber}
          </button>
        )}

        <p className="font-mono text-[10px] text-[#404040]">
          Modelled Room-Level Estimates (Synthetic). Simulation updates run locally with zero AI calls.
        </p>
      </div>
    </aside>
  );
}

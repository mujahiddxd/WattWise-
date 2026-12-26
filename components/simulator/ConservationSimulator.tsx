"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Sliders, Check, Undo2, RotateCcw } from "lucide-react";
import { formatInr } from "@/lib/calculations/format";
import { useSimulationStore } from "@/store/simulationStore";
import type { WholeBuildingSimResult } from "@/lib/simulation/hotel-savings-lab";
import type { ApplianceRecord, ConservationAction, ReplacementOption } from "@/types";

interface ConservationSimulatorProps {
  simResult: WholeBuildingSimResult;
  appliances?: ApplianceRecord[];
  replacementOptions: ReplacementOption[];
  availableActions: ConservationAction[];
  appliedActionIds: string[];
  onToggleAction: (action: ConservationAction) => void;
}

export function ConservationSimulator({
  simResult,
  appliances = [],
  replacementOptions,
  availableActions,
  appliedActionIds,
  onToggleAction,
}: ConservationSimulatorProps) {
  const globalControls = useSimulationStore((s) => s.globalControls);
  const beeSetpointPctPerDegree = useSimulationStore((s) => s.beeSetpointPctPerDegree);
  const setGlobalControl = useSimulationStore((s) => s.setGlobalControl);
  const setBeeSetpointPctPerDegree = useSimulationStore((s) => s.setBeeSetpointPctPerDegree);
  const resetSimulation = useSimulationStore((s) => s.resetSimulation);

  const fanOptions = replacementOptions.filter((o) => o.applianceType === "fan");
  const acOptions = replacementOptions.filter((o) => o.applianceType === "ac");
  const activeFans = appliances.filter((a) => a.type === "fan");
  const activeAcs = appliances.filter((a) => a.type === "ac");
  const sampleFan = activeFans[0];
  const sampleAc = activeAcs[0];

  return (
    <section className="card-brutal overflow-hidden bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
        <div className="flex items-center gap-2">
          <Sliders className="h-5 w-5 text-[#0A0A0A]" />
          <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
            Phase 9 · Conservation Simulator (Zero AI Calls)
          </h2>
        </div>
        <button
          type="button"
          onClick={resetSimulation}
          className="btn-secondary inline-flex items-center gap-1 px-3 py-1 text-xs uppercase"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Simulation
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-4 lg:col-span-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* AC Operating Hours */}
            <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3">
              <div className="flex justify-between font-mono text-[11px] font-bold">
                <span>AC Hours Change</span>
                <span>
                  {globalControls.acHoursDeltaPct >= 0 ? "+" : ""}
                  {globalControls.acHoursDeltaPct}%
                </span>
              </div>
              <input
                type="range"
                min={-50}
                max={20}
                step={5}
                value={globalControls.acHoursDeltaPct}
                onChange={(e) => setGlobalControl("acHoursDeltaPct", Number(e.target.value))}
                className="mt-2 w-full accent-[#3B82F6]"
              />
            </div>

            {/* AC Temperature Setpoint */}
            <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3">
              <div className="flex justify-between font-mono text-[11px] font-bold">
                <span>AC Setpoint Shift</span>
                <span>
                  {globalControls.acSetpointDeltaC >= 0 ? "+" : ""}
                  {globalControls.acSetpointDeltaC}°C
                </span>
              </div>
              <input
                type="range"
                min={-2}
                max={4}
                step={1}
                value={globalControls.acSetpointDeltaC}
                onChange={(e) => setGlobalControl("acSetpointDeltaC", Number(e.target.value))}
                className="mt-2 w-full accent-[#3B82F6]"
              />
              <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-[#404040]">
                <span>BEE factor (editable):</span>
                <input
                  type="number"
                  min={0}
                  max={12}
                  step={1}
                  value={beeSetpointPctPerDegree}
                  onChange={(e) => setBeeSetpointPctPerDegree(Number(e.target.value))}
                  className="w-12 border border-[#0A0A0A] bg-white px-1 text-right font-bold"
                />
                <span>%/°C</span>
              </div>
            </div>

            {/* Fan Power Dropdown */}
            {activeFans.length > 0 && (
              <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3">
                <label className="block font-mono text-[11px] font-bold">
                  Fan Power ({activeFans.length} Units)
                </label>
                <select
                  value={globalControls.fanOptionId ?? ""}
                  onChange={(e) =>
                    setGlobalControl("fanOptionId", e.target.value || undefined)
                  }
                  className="mt-1.5 w-full border-2 border-[#0A0A0A] bg-white px-2 py-1 font-mono text-xs font-bold"
                >
                  <option value="">
                    Existing {sampleFan?.brand ?? "Standard"} ({sampleFan?.avgOperatingPowerWatts ?? 75}W)
                  </option>
                  {fanOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.brand} {opt.energyRating} ({opt.avgOperatingPowerWatts}W)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* AC Fleet Replacement Dropdown */}
            {activeAcs.length > 0 && (
              <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3">
                <label className="block font-mono text-[11px] font-bold">
                  AC Efficiency ({activeAcs.length} Units)
                </label>
                <select
                  value={globalControls.acOptionId ?? ""}
                  onChange={(e) =>
                    setGlobalControl("acOptionId", e.target.value || undefined)
                  }
                  className="mt-1.5 w-full border-2 border-[#0A0A0A] bg-white px-2 py-1 font-mono text-xs font-bold"
                >
                  <option value="">
                    Existing {sampleAc?.brand ?? "Standard"} {sampleAc?.energyRating ?? ""} ({(sampleAc?.avgOperatingPowerWatts ?? 1200).toLocaleString("en-IN")}W)
                  </option>
                  {acOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.brand} {opt.energyRating} ({opt.avgOperatingPowerWatts}W)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Lighting Duration */}
            <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3">
              <div className="flex justify-between font-mono text-[11px] font-bold">
                <span>Lighting Duration</span>
                <span>
                  {globalControls.lightingHoursDelta >= 0 ? "+" : ""}
                  {globalControls.lightingHoursDelta} hrs/d
                </span>
              </div>
              <input
                type="range"
                min={-3}
                max={3}
                step={0.5}
                value={globalControls.lightingHoursDelta}
                onChange={(e) => setGlobalControl("lightingHoursDelta", Number(e.target.value))}
                className="mt-2 w-full accent-[#3B82F6]"
              />
            </div>

            {/* Water Heater Duration */}
            <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3">
              <div className="flex justify-between font-mono text-[11px] font-bold">
                <span>Water Heater Duration</span>
                <span>
                  {globalControls.waterHeaterHoursDelta >= 0 ? "+" : ""}
                  {globalControls.waterHeaterHoursDelta} hrs/d
                </span>
              </div>
              <input
                type="range"
                min={-0.3}
                max={0.4}
                step={0.05}
                value={globalControls.waterHeaterHoursDelta}
                onChange={(e) =>
                  setGlobalControl("waterHeaterHoursDelta", Number(e.target.value))
                }
                className="mt-2 w-full accent-[#3B82F6]"
              />
            </div>

            {/* Occupancy Counter */}
            <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3 sm:col-span-2">
              <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                <span>Room Occupancy Assumption</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setGlobalControl(
                        "occupancyScalePct",
                        Math.max(50, globalControls.occupancyScalePct - 5)
                      )
                    }
                    className="btn-secondary px-2 py-0.5 text-xs"
                  >
                    −
                  </button>
                  <span className="w-12 text-center border border-[#0A0A0A] bg-white py-0.5">
                    {globalControls.occupancyScalePct}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setGlobalControl(
                        "occupancyScalePct",
                        Math.min(100, globalControls.occupancyScalePct + 5)
                      )
                    }
                    className="btn-secondary px-2 py-0.5 text-xs"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Suggested Actions Sync (Apply/Undo, zero AI re-run) */}
          {availableActions.length > 0 && (
            <div className="space-y-2 border-t-2 border-[#0A0A0A] pt-3">
              <p className="font-mono text-[11px] font-bold uppercase text-[#404040]">
                Recommended Actions (Synced with Investigation & Digital Twin)
              </p>
              <div className="space-y-2">
                {availableActions.map((act) => {
                  const applied = appliedActionIds.includes(act.id);
                  return (
                    <div
                      key={act.id}
                      className={`flex items-center justify-between gap-2 border-2 border-[#0A0A0A] px-3 py-2 text-xs ${
                        applied ? "bg-[#22C55E]/15" : "bg-white"
                      }`}
                    >
                      <div>
                        <p className="font-bold">{act.title}</p>
                        <p className="font-mono text-[10px] text-[#404040]">
                          Est. {formatInr(act.projectedMonthlySavingsInr)}/mo ·{" "}
                          {act.investmentInr === 0 ? "₹0 cost" : formatInr(act.investmentInr)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleAction(act)}
                        className={
                          applied
                            ? "btn-secondary inline-flex shrink-0 items-center gap-1 px-2.5 py-1 text-[10px] uppercase"
                            : "btn-volt shrink-0 px-2.5 py-1 text-[10px]"
                        }
                      >
                        {applied ? (
                          <>
                            <Check className="h-3 w-3 text-[#22C55E]" /> Applied ·{" "}
                            <Undo2 className="h-3 w-3" />
                          </>
                        ) : (
                          "Apply"
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Chart Column */}
        <div className="space-y-4 lg:col-span-6">
          <div className="border-2 border-[#0A0A0A] bg-white p-4">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#404040]">
              Baseline vs Simulated Monthly Consumption (kWh / 30d)
            </h3>
            <div className="mt-3 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={simResult.byCategory} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#0A0A0A" strokeOpacity={0.15} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: "#0A0A0A", fontSize: 11, fontFamily: "monospace" }} stroke="#0A0A0A" strokeWidth={2} />
                  <YAxis tick={{ fill: "#0A0A0A", fontSize: 11, fontFamily: "monospace" }} stroke="#0A0A0A" strokeWidth={2} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      border: "2px solid #0A0A0A",
                      boxShadow: "4px 4px 0px #0A0A0A",
                      fontFamily: "monospace",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="baselineMonthlyKwh" name="Original kWh" fill="#0A0A0A" stroke="#0A0A0A" strokeWidth={2} />
                  <Bar dataKey="simulatedMonthlyKwh" name="Simulated kWh" fill="#3B82F6" stroke="#0A0A0A" strokeWidth={2} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-x-auto border-2 border-[#0A0A0A]">
            <table className="w-full text-left font-mono text-xs">
              <thead className="border-b-2 border-[#0A0A0A] bg-[#F4F1EA] uppercase">
                <tr>
                  <th className="px-3 py-2">Metric (30-Day Equivalent)</th>
                  <th className="px-3 py-2 text-right">Original</th>
                  <th className="px-3 py-2 text-right">Simulated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0A0A0A]/20 bg-white">
                <tr>
                  <td className="px-3 py-2">Monthly Consumption</td>
                  <td className="px-3 py-2 text-right tabular-nums-mono">
                    {simResult.baselineMonthlyKwh.toLocaleString("en-IN")} kWh
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums-mono font-bold text-[#3B82F6]">
                    {simResult.simulatedMonthlyKwh.toLocaleString("en-IN")} kWh
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2">Monthly Electricity Expense</td>
                  <td className="px-3 py-2 text-right tabular-nums-mono">
                    {formatInr(simResult.baselineMonthlyCostInr)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums-mono font-bold">
                    {formatInr(simResult.simulatedMonthlyCostInr)}
                  </td>
                </tr>
                <tr className="bg-[#22C55E]/15 font-bold">
                  <td className="px-3 py-2">Projected Monthly Savings</td>
                  <td className="px-3 py-2 text-right">—</td>
                  <td className="px-3 py-2 text-right tabular-nums-mono">
                    {formatInr(simResult.projectedMonthlySavingsInr)}
                  </td>
                </tr>
                <tr className="bg-[#22C55E]/25 font-bold">
                  <td className="px-3 py-2">Projected Annual Savings</td>
                  <td className="px-3 py-2 text-right">—</td>
                  <td className="px-3 py-2 text-right tabular-nums-mono">
                    {formatInr(simResult.projectedAnnualSavingsInr)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="font-mono text-[10px] text-[#404040]">
            ESTIMATED PROJECTION — Not measured or guaranteed reductions. Original historical data remains immutable.
          </p>
        </div>
      </div>
    </section>
  );
}

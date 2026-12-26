"use client";

import { useState } from "react";
import { ArrowLeftRight, Check, Info } from "lucide-react";
import { compareApplianceAlternative } from "@/lib/calculations/appliance-energy";
import { formatInr } from "@/lib/calculations/format";
import { useSimulationStore } from "@/store/simulationStore";
import type { ApplianceRecord, ApplianceType, ReplacementOption } from "@/types";

interface ApplianceComparatorProps {
  appliances: ApplianceRecord[];
  replacementOptions: ReplacementOption[];
  ratePerKwh: number;
}

const TYPE_OPTIONS: Array<{ type: ApplianceType; label: string; defaultHours: number }> = [
  { type: "ac", label: "Air Conditioner (1.5T 3★)", defaultHours: 8 },
  { type: "fan", label: "Ceiling Fan (75W)", defaultHours: 8 },
  { type: "led", label: "LED Light (12W)", defaultHours: 6 },
  { type: "tv", label: "LED TV (100W)", defaultHours: 3 },
  { type: "water_heater", label: "Water Heater (2,000W)", defaultHours: 1 },
  { type: "refrigerator", label: "Refrigerator (200W)", defaultHours: 24 },
];

export function ApplianceComparator({
  appliances,
  replacementOptions,
  ratePerKwh,
}: ApplianceComparatorProps) {
  const [selectedType, setSelectedType] = useState<ApplianceType>("ac");
  const [dailyHours, setDailyHours] = useState<number>(8);

  const globalControls = useSimulationStore((s) => s.globalControls);
  const setGlobalControl = useSimulationStore((s) => s.setGlobalControl);

  const availableTypeOptions = TYPE_OPTIONS.filter((t) =>
    appliances.some((a) => a.type === t.type)
  );
  const activeType = availableTypeOptions.some((t) => t.type === selectedType)
    ? selectedType
    : availableTypeOptions[0]?.type ?? selectedType;

  const existingSample = appliances.find((a) => a.type === activeType);
  const alternatives = replacementOptions.filter((o) => o.applianceType === activeType);

  if (!existingSample || alternatives.length === 0) return null;

  const comparisons = alternatives.map((opt) => ({
    opt,
    cmp: compareApplianceAlternative(existingSample, dailyHours, opt, ratePerKwh, 30),
  }));

  const handleApplyOption = (opt: ReplacementOption) => {
    if (opt.applianceType === "ac") {
      setGlobalControl(
        "acOptionId",
        globalControls.acOptionId === opt.id ? undefined : opt.id
      );
    } else if (opt.applianceType === "fan") {
      setGlobalControl(
        "fanOptionId",
        globalControls.fanOptionId === opt.id ? undefined : opt.id
      );
    }
  };

  return (
    <section className="card-brutal overflow-hidden bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#0A0A0A] bg-[#3B82F6] px-5 py-3 text-white">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="h-5 w-5" />
          <h2 className="font-display text-base font-bold uppercase tracking-tight">
            Phase 8 · Appliance Comparator
          </h2>
        </div>
        <span className="border-2 border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0A0A0A]">
          Estimated Projection · Synthetic Specs
        </span>
      </div>

      <div className="space-y-5 p-5">
        {/* Controls */}
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[220px]">
            <label className="block font-mono text-[11px] font-bold uppercase text-[#404040]">
              Select Appliance Type
            </label>
            <select
              value={activeType}
              onChange={(e) => {
                const t = e.target.value as ApplianceType;
                setSelectedType(t);
                const def = TYPE_OPTIONS.find((x) => x.type === t);
                if (def) setDailyHours(def.defaultHours);
              }}
              className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-3 py-2 font-mono text-xs font-bold"
            >
              {availableTypeOptions.map((t) => (
                <option key={t.type} value={t.type}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full max-w-xs">
            <div className="flex items-center justify-between font-mono text-[11px] font-bold">
              <span>ASSUMED DAILY USAGE</span>
              <span className="border border-[#0A0A0A] bg-[#FACC15] px-1.5 py-0.5">
                {dailyHours} hrs/day
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={24}
              step={0.5}
              value={dailyHours}
              onChange={(e) => setDailyHours(Number(e.target.value))}
              className="mt-2 w-full accent-[#3B82F6]"
            />
          </div>
        </div>

        {/* Comparison Matrix */}
        <div className="overflow-x-auto border-2 border-[#0A0A0A]">
          <table className="w-full text-left font-mono text-xs">
            <thead className="border-b-2 border-[#0A0A0A] bg-[#F4F1EA] uppercase">
              <tr>
                <th className="px-4 py-2.5">Specification</th>
                <th className="px-4 py-2.5 bg-white">
                  Existing ({existingSample.brand} {existingSample.energyRating})
                </th>
                {comparisons.map(({ opt }) => (
                  <th key={opt.id} className="px-4 py-2.5 bg-[#FFF3C4]">
                    {opt.brand} {opt.energyRating}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0A0A0A]/20">
              <tr>
                <td className="px-4 py-2 font-bold">Avg Assumed Power</td>
                <td className="px-4 py-2 tabular-nums-mono">
                  {(existingSample.avgOperatingPowerWatts / 1000).toFixed(3)} kW
                </td>
                {comparisons.map(({ opt }) => (
                  <td key={opt.id} className="px-4 py-2 tabular-nums-mono font-bold">
                    {(opt.avgOperatingPowerWatts / 1000).toFixed(3)} kW
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-2 font-bold">Monthly Consumption (30d)</td>
                <td className="px-4 py-2 tabular-nums-mono">
                  {comparisons[0]?.cmp.existing.monthlyKwh ?? "—"} kWh
                </td>
                {comparisons.map(({ opt, cmp }) => (
                  <td key={opt.id} className="px-4 py-2 tabular-nums-mono">
                    {cmp.alternative.monthlyKwh} kWh
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-2 font-bold">Monthly Expense (₹{ratePerKwh}/kWh)</td>
                <td className="px-4 py-2 tabular-nums-mono">
                  {comparisons[0] ? formatInr(comparisons[0].cmp.existing.monthlyCostInr) : "—"}
                </td>
                {comparisons.map(({ opt, cmp }) => (
                  <td key={opt.id} className="px-4 py-2 tabular-nums-mono font-bold">
                    {formatInr(cmp.alternative.monthlyCostInr)}
                  </td>
                ))}
              </tr>
              <tr className="bg-[#22C55E]/15">
                <td className="px-4 py-2 font-bold">Est. Monthly Savings (1 unit)</td>
                <td className="px-4 py-2">—</td>
                {comparisons.map(({ opt, cmp }) => (
                  <td key={opt.id} className="px-4 py-2 tabular-nums-mono font-bold text-[#0A0A0A]">
                    {formatInr(cmp.projectedMonthlyCostSavingsInr)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-2 font-bold">Est. Annual Savings (1 unit)</td>
                <td className="px-4 py-2">—</td>
                {comparisons.map(({ opt, cmp }) => (
                  <td key={opt.id} className="px-4 py-2 tabular-nums-mono">
                    {formatInr(cmp.projectedAnnualCostSavingsInr)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-2 font-bold">Est. Investment</td>
                <td className="px-4 py-2">₹0</td>
                {comparisons.map(({ opt }) => (
                  <td key={opt.id} className="px-4 py-2 tabular-nums-mono">
                    {formatInr(opt.estimatedInvestmentInr)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-2 font-bold">Est. Payback</td>
                <td className="px-4 py-2">—</td>
                {comparisons.map(({ opt, cmp }) => (
                  <td key={opt.id} className="px-4 py-2 tabular-nums-mono">
                    {cmp.recoversInvestment && cmp.paybackMonths !== null
                      ? `${cmp.paybackMonths} months`
                      : "Does not recover"}
                  </td>
                ))}
              </tr>
              {(activeType === "ac" || activeType === "fan") && (
                <tr>
                  <td className="px-4 py-2.5 font-bold">Simulate Fleet Swap</td>
                  <td className="px-4 py-2.5 text-[#404040]">Baseline</td>
                  {comparisons.map(({ opt }) => {
                    const isApplied =
                      (activeType === "ac" && globalControls.acOptionId === opt.id) ||
                      (activeType === "fan" && globalControls.fanOptionId === opt.id);
                    return (
                      <td key={opt.id} className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => handleApplyOption(opt)}
                          className={
                            isApplied
                              ? "btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-[11px] uppercase"
                              : "btn-volt inline-flex items-center gap-1 px-3 py-1.5 text-[11px]"
                          }
                        >
                          {isApplied ? (
                            <>
                              <Check className="h-3 w-3 text-[#22C55E]" />
                              Applied (Remove)
                            </>
                          ) : (
                            "Apply to Simulator"
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#404040]">
          <Info className="h-3.5 w-3.5 shrink-0" />
          Synthetic wattage specifications used for comparison. Brand and star ratings alone do not guarantee field consumption.
        </p>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, Check, Info } from "lucide-react";
import { compareApplianceAlternative } from "@/lib/calculations/appliance-energy";
import {
  BRAND_CATALOG,
  brandSpecToReplacementOption,
  computeEffectiveWatts,
  getBrandsForType,
  getSpecsForTypeAndBrand,
} from "@/lib/calculations/brand-catalog";
import { formatInr } from "@/lib/calculations/format";
import { useSimulationStore } from "@/store/simulationStore";
import type { ApplianceRecord, ApplianceType, ReplacementOption } from "@/types";

interface ApplianceComparatorProps {
  appliances: ApplianceRecord[];
  replacementOptions: ReplacementOption[];
  ratePerKwh: number;
}

const TYPE_OPTIONS: Array<{ type: ApplianceType; label: string; defaultHours: number }> = [
  { type: "ac", label: "Air Conditioner", defaultHours: 8 },
  { type: "fan", label: "Ceiling Fan", defaultHours: 8 },
  { type: "led", label: "LED Light", defaultHours: 6 },
  { type: "tv", label: "LED TV", defaultHours: 3 },
  { type: "water_heater", label: "Water Heater", defaultHours: 1 },
  { type: "refrigerator", label: "Refrigerator", defaultHours: 24 },
];

export function ApplianceComparator({
  appliances,
  replacementOptions,
  ratePerKwh,
}: ApplianceComparatorProps) {
  const availableTypeOptions = useMemo(() => {
    const filtered = TYPE_OPTIONS.filter((t) =>
      appliances.some((a) => a.type === t.type)
    );
    return filtered.length > 0 ? filtered : TYPE_OPTIONS;
  }, [appliances]);

  const [selectedType, setSelectedType] = useState<ApplianceType>(
    availableTypeOptions[0]?.type ?? "ac"
  );
  const [dailyHours, setDailyHours] = useState<number>(
    availableTypeOptions[0]?.defaultHours ?? 8
  );

  // Strict brand selection for comparison against the active inventory baseline
  const catalogBrands = useMemo(
    () => getBrandsForType(selectedType),
    [selectedType]
  );
  const [compareBrand, setCompareBrand] = useState<string>(
    () => catalogBrands[0] ?? ""
  );
  const brandSpecs = useMemo(
    () => getSpecsForTypeAndBrand(selectedType, compareBrand),
    [selectedType, compareBrand]
  );
  const [compareSpecId, setCompareSpecId] = useState<string>(
    () => brandSpecs[0]?.id ?? ""
  );
  const [manualWattsInput, setManualWattsInput] = useState<string>("");

  const globalControls = useSimulationStore((s) => s.globalControls);
  const setGlobalControl = useSimulationStore((s) => s.setGlobalControl);

  useEffect(() => {
    if (!availableTypeOptions.some((t) => t.type === selectedType)) {
      const first = availableTypeOptions[0];
      if (first) {
        setSelectedType(first.type);
        setDailyHours(first.defaultHours);
      }
    }
  }, [availableTypeOptions, selectedType]);

  useEffect(() => {
    const nextBrands = getBrandsForType(selectedType);
    if (!nextBrands.includes(compareBrand)) {
      setCompareBrand(nextBrands[0] ?? "");
    }
  }, [selectedType, compareBrand]);

  useEffect(() => {
    const nextSpecs = getSpecsForTypeAndBrand(selectedType, compareBrand);
    if (nextSpecs.length > 0 && !nextSpecs.some((s) => s.id === compareSpecId)) {
      setCompareSpecId(nextSpecs[0].id);
    }
  }, [selectedType, compareBrand, compareSpecId]);

  const activeCatalogSpec = useMemo(
    () =>
      brandSpecs.find((s) => s.id === compareSpecId) ??
      brandSpecs[0] ??
      BRAND_CATALOG.find(
        (b) =>
          b.applianceType === selectedType &&
          b.brand.toLowerCase() === compareBrand.toLowerCase()
      ) ??
      null,
    [brandSpecs, compareSpecId, selectedType, compareBrand]
  );

  // Baseline sample from active inventory (or fallback to first spec of that type if none)
  const existingFromInventory = appliances.find((a) => a.type === selectedType);
  const fallbackBaselineSpec = BRAND_CATALOG.find(
    (b) => b.applianceType === selectedType
  );
  const existingBaseline: Pick<
    ApplianceRecord,
    "brand" | "energyRating" | "avgOperatingPowerWatts" | "ratedPowerWatts" | "assumedDutyCycle" | "specSource"
  > | null = existingFromInventory
    ? existingFromInventory
    : fallbackBaselineSpec
      ? {
          brand: fallbackBaselineSpec.brand,
          energyRating: fallbackBaselineSpec.energyRating,
          avgOperatingPowerWatts: fallbackBaselineSpec.avgOperatingPowerWatts,
          ratedPowerWatts: fallbackBaselineSpec.ratedPowerWatts,
          assumedDutyCycle: fallbackBaselineSpec.assumedDutyCycle,
          specSource: fallbackBaselineSpec.specSource,
        }
      : null;

  if (!existingBaseline) return null;

  const parsedManualWatts =
    manualWattsInput.trim() !== "" &&
    Number.isFinite(Number(manualWattsInput)) &&
    Number(manualWattsInput) > 0
      ? Number(manualWattsInput)
      : undefined;

  const effectiveBaseline =
    parsedManualWatts !== undefined
      ? {
          ...existingBaseline,
          avgOperatingPowerWatts: computeEffectiveWatts(
            parsedManualWatts,
            existingBaseline.assumedDutyCycle ?? 1
          ),
          ratedPowerWatts: parsedManualWatts,
          specSource: "Editable Estimate" as const,
        }
      : existingBaseline;

  const fleetAlternatives = replacementOptions.filter(
    (o) => o.applianceType === selectedType
  );

  const selectedBrandOption = activeCatalogSpec
    ? brandSpecToReplacementOption(activeCatalogSpec)
    : null;

  const alternatives: Array<{
    opt: ReplacementOption;
    isFleetOption: boolean;
    specSourceLabel: string;
    ratedPowerWatts?: number;
    assumedDutyCycle?: number;
  }> = [];

  if (selectedBrandOption && activeCatalogSpec) {
    alternatives.push({
      opt: selectedBrandOption,
      isFleetOption: false,
      specSourceLabel: activeCatalogSpec.specSource,
      ratedPowerWatts: activeCatalogSpec.ratedPowerWatts,
      assumedDutyCycle: activeCatalogSpec.assumedDutyCycle,
    });
  }

  for (const fleetOpt of fleetAlternatives) {
    if (
      selectedBrandOption &&
      fleetOpt.brand.toLowerCase() === selectedBrandOption.brand.toLowerCase() &&
      fleetOpt.avgOperatingPowerWatts === selectedBrandOption.avgOperatingPowerWatts
    ) {
      continue;
    }
    alternatives.push({
      opt: fleetOpt,
      isFleetOption: true,
      specSourceLabel: "Editable Estimate",
    });
  }

  const comparisons = alternatives.map((item) => ({
    ...item,
    cmp: compareApplianceAlternative(
      effectiveBaseline,
      dailyHours,
      item.opt,
      ratePerKwh,
      30
    ),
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
            Phase 8 · Brand-Accurate Appliance Comparator
          </h2>
        </div>
        <span className="border-2 border-[#0A0A0A] bg-white px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0A0A0A]">
          Rated / Editable Estimates · Never Field-Measured
        </span>
      </div>

      <div className="space-y-5 p-5">
        {/* Controls */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="cmp-type"
              className="block font-mono text-[11px] font-bold uppercase text-[#404040]"
            >
              1. Appliance Type
            </label>
            <select
              id="cmp-type"
              value={selectedType}
              onChange={(e) => {
                const t = e.target.value as ApplianceType;
                setSelectedType(t);
                setManualWattsInput("");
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

          <div>
            <label
              htmlFor="cmp-brand"
              className="block font-mono text-[11px] font-bold uppercase text-[#404040]"
            >
              2. Compare Company / Brand
            </label>
            <select
              id="cmp-brand"
              value={compareBrand}
              onChange={(e) => setCompareBrand(e.target.value)}
              className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-3 py-2 font-mono text-xs font-bold"
            >
              {catalogBrands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="cmp-model"
              className="block font-mono text-[11px] font-bold uppercase text-[#404040]"
            >
              3. Brand Capacity / Star Spec
            </label>
            <select
              id="cmp-model"
              value={activeCatalogSpec?.id ?? ""}
              onChange={(e) => setCompareSpecId(e.target.value)}
              className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-3 py-2 font-mono text-xs font-bold"
            >
              {brandSpecs.map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.capacity} · {spec.energyRating} ({spec.ratedPowerWatts}W)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="cmp-manual-watts"
              className="block font-mono text-[11px] font-bold uppercase text-[#404040]"
            >
              Existing Nameplate Override (W)
            </label>
            <input
              id="cmp-manual-watts"
              type="number"
              min={1}
              max={25000}
              placeholder={`Default ${existingBaseline.ratedPowerWatts ?? existingBaseline.avgOperatingPowerWatts}W`}
              value={manualWattsInput}
              onChange={(e) => setManualWattsInput(e.target.value)}
              className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-3 py-2 font-mono text-xs font-bold"
            />
          </div>
        </div>

        <div className="max-w-sm">
          <div className="flex items-center justify-between font-mono text-[11px] font-bold">
            <span>ASSUMED DAILY USAGE</span>
            <span className="border border-[#0A0A0A] bg-[#FACC15] px-1.5 py-0.5">
              {dailyHours} hrs/day
            </span>
          </div>
          <input
            type="range"
            aria-label="Assumed daily usage hours"
            min={0.5}
            max={24}
            step={0.5}
            value={dailyHours}
            onChange={(e) => setDailyHours(Number(e.target.value))}
            className="mt-2 w-full accent-[#3B82F6]"
          />
        </div>

        {/* Comparison Matrix */}
        <div className="overflow-x-auto border-2 border-[#0A0A0A]">
          <table className="w-full text-left font-mono text-xs">
            <thead className="border-b-2 border-[#0A0A0A] bg-[#F4F1EA] uppercase">
              <tr>
                <th className="px-4 py-2.5">Specification</th>
                <th className="px-4 py-2.5 bg-white">
                  Existing ({effectiveBaseline.brand} {effectiveBaseline.energyRating})
                </th>
                {comparisons.map(({ opt }) => (
                  <th key={opt.id} className="px-4 py-2.5 bg-[#FFF3C4]">
                    {opt.brand} {opt.energyRating} ({opt.capacity})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0A0A0A]/20">
              <tr>
                <td className="px-4 py-2 font-bold">Spec Source</td>
                <td className="px-4 py-2 text-[11px]">
                  {effectiveBaseline.specSource ?? "Editable Estimate"}
                </td>
                {comparisons.map(({ opt, specSourceLabel }) => (
                  <td key={opt.id} className="px-4 py-2 text-[11px] font-bold">
                    {specSourceLabel}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-2 font-bold">Rated Power / Duty Cycle</td>
                <td className="px-4 py-2 tabular-nums-mono">
                  {effectiveBaseline.ratedPowerWatts ?? effectiveBaseline.avgOperatingPowerWatts}W
                  {effectiveBaseline.assumedDutyCycle !== undefined
                    ? ` × ${effectiveBaseline.assumedDutyCycle}`
                    : ""}
                </td>
                {comparisons.map(({ opt, ratedPowerWatts, assumedDutyCycle }) => (
                  <td key={opt.id} className="px-4 py-2 tabular-nums-mono">
                    {ratedPowerWatts ?? opt.avgOperatingPowerWatts}W
                    {assumedDutyCycle !== undefined ? ` × ${assumedDutyCycle}` : ""}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-2 font-bold">Avg Operating Power</td>
                <td className="px-4 py-2 tabular-nums-mono">
                  {(effectiveBaseline.avgOperatingPowerWatts / 1000).toFixed(3)} kW (
                  {effectiveBaseline.avgOperatingPowerWatts}W)
                </td>
                {comparisons.map(({ opt }) => (
                  <td key={opt.id} className="px-4 py-2 tabular-nums-mono font-bold">
                    {(opt.avgOperatingPowerWatts / 1000).toFixed(3)} kW (
                    {opt.avgOperatingPowerWatts}W)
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
                  {comparisons[0]
                    ? formatInr(comparisons[0].cmp.existing.monthlyCostInr)
                    : "—"}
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
                  <td
                    key={opt.id}
                    className="px-4 py-2 tabular-nums-mono font-bold text-[#0A0A0A]"
                  >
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
              {(selectedType === "ac" || selectedType === "fan") && (
                <tr>
                  <td className="px-4 py-2.5 font-bold">Simulate Fleet Swap</td>
                  <td className="px-4 py-2.5 text-[#404040]">Baseline</td>
                  {comparisons.map(({ opt, isFleetOption }) => {
                    if (!isFleetOption) {
                      return (
                        <td key={opt.id} className="px-4 py-2.5 text-[#404040]">
                          Brand spec comparison
                        </td>
                      );
                    }
                    const isApplied =
                      (selectedType === "ac" && globalControls.acOptionId === opt.id) ||
                      (selectedType === "fan" && globalControls.fanOptionId === opt.id);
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
          Comparisons use the exact selected brand&apos;s rated wattage × assumed duty cycle (never swapped to a default brand). Not field-measured consumption.
        </p>
      </div>
    </section>
  );
}

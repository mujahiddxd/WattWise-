"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react";
import {
  DEFAULT_DEMO_TARIFF,
  EDITABLE_ITEMIZED_TARIFF_TEMPLATE,
} from "@/lib/calculations/client-engine";
import { formatInr } from "@/lib/calculations/format";
import { useInvestigationStore } from "@/store/investigationStore";

export function TariffBreakdownPanel() {
  const [expanded, setExpanded] = useState(false);
  const tariffConfig = useInvestigationStore((s) => s.tariffConfig);
  const breakdown = useInvestigationStore((s) => s.currentTariffBreakdown);
  const setTariffConfig = useInvestigationStore((s) => s.setTariffConfig);

  if (!breakdown) return null;

  const updateNum = (field: keyof typeof tariffConfig, raw: string) => {
    const val = Number(raw);
    if (!Number.isFinite(val) || val < 0) return;
    setTariffConfig({ ...tariffConfig, [field]: val });
  };

  return (
    <section className="card-brutal overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between bg-white px-5 py-3.5 text-left hover:bg-[#F4F1EA]"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center border-2 border-[#0A0A0A] bg-[#3B82F6] text-white">
            <SlidersHorizontal className="h-4 w-4" />
          </span>
          <span className="font-display text-sm font-bold uppercase tracking-tight">
            Configurable Tariff Breakdown
          </span>
          <span className="border-2 border-[#0A0A0A] bg-[#F4F1EA] px-2 py-0.5 font-mono text-[11px] font-bold">
            {tariffConfig.mode === "flat_demo"
              ? `FLAT ₹${tariffConfig.flatRatePerKwh}/kWh`
              : `ITEMIZED · EFF ₹${breakdown.effectiveRatePerKwh.toFixed(2)}/kWh`}
          </span>
          <span className="font-mono text-[11px] text-[#404040]">
            (Editable assumption — not universal to all of Mumbai)
          </span>
        </div>
        {expanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
      </button>

      {expanded && (
        <div className="border-t-2 border-[#0A0A0A] bg-[#F4F1EA] p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTariffConfig(DEFAULT_DEMO_TARIFF)}
              className={`border-2 border-[#0A0A0A] px-3 py-1.5 font-mono text-xs font-bold uppercase ${
                tariffConfig.mode === "flat_demo"
                  ? "bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A]"
                  : "bg-white"
              }`}
            >
              Flat Demo Rate (₹10/kWh)
            </button>
            <button
              type="button"
              onClick={() => setTariffConfig(EDITABLE_ITEMIZED_TARIFF_TEMPLATE)}
              className={`border-2 border-[#0A0A0A] px-3 py-1.5 font-mono text-xs font-bold uppercase ${
                tariffConfig.mode === "itemized"
                  ? "bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A]"
                  : "bg-white"
              }`}
            >
              Itemized Tariff Template
            </button>
          </div>

          {tariffConfig.mode === "flat_demo" ? (
            <div className="card-brutal max-w-xs p-3 bg-white">
              <label className="block font-mono text-[11px] font-bold uppercase text-[#404040]">
                Demo Rate (₹ / kWh)
              </label>
              <input
                type="number"
                step="0.25"
                min="0"
                value={tariffConfig.flatRatePerKwh}
                onChange={(e) => updateNum("flatRatePerKwh", e.target.value)}
                className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-sm font-bold"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="card-brutal p-3 bg-white">
                <label className="block font-mono text-[11px] font-bold uppercase text-[#404040]">
                  Energy Charge (₹/kWh)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={tariffConfig.energyChargePerKwh}
                  onChange={(e) => updateNum("energyChargePerKwh", e.target.value)}
                  className="mt-1 w-full border-2 border-[#0A0A0A] px-2.5 py-1.5 font-mono text-sm font-bold"
                />
              </div>
              <div className="card-brutal p-3 bg-white">
                <label className="block font-mono text-[11px] font-bold uppercase text-[#404040]">
                  Fixed Charge (₹ / 30d)
                </label>
                <input
                  type="number"
                  step="50"
                  min="0"
                  value={tariffConfig.fixedChargePerCycleInr}
                  onChange={(e) => updateNum("fixedChargePerCycleInr", e.target.value)}
                  className="mt-1 w-full border-2 border-[#0A0A0A] px-2.5 py-1.5 font-mono text-sm font-bold"
                />
              </div>
              <div className="card-brutal p-3 bg-white">
                <label className="block font-mono text-[11px] font-bold uppercase text-[#404040]">
                  FAC (₹/kWh)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  value={tariffConfig.fuelAdjustmentChargePerKwh}
                  onChange={(e) => updateNum("fuelAdjustmentChargePerKwh", e.target.value)}
                  className="mt-1 w-full border-2 border-[#0A0A0A] px-2.5 py-1.5 font-mono text-sm font-bold"
                />
              </div>
              <div className="card-brutal p-3 bg-white">
                <label className="block font-mono text-[11px] font-bold uppercase text-[#404040]">
                  Electricity Duty (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={tariffConfig.electricityDutyPercent}
                  onChange={(e) => updateNum("electricityDutyPercent", e.target.value)}
                  className="mt-1 w-full border-2 border-[#0A0A0A] px-2.5 py-1.5 font-mono text-sm font-bold"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="border-2 border-[#0A0A0A] bg-white p-2.5">
              <p className="font-mono text-[10px] uppercase text-[#404040]">Energy Charge</p>
              <p className="tabular-nums-mono text-sm font-bold">{formatInr(breakdown.energyChargeInr, 2)}</p>
            </div>
            <div className="border-2 border-[#0A0A0A] bg-white p-2.5">
              <p className="font-mono text-[10px] uppercase text-[#404040]">Fixed ({breakdown.billingDays}d)</p>
              <p className="tabular-nums-mono text-sm font-bold">{formatInr(breakdown.fixedChargeInr, 2)}</p>
            </div>
            <div className="border-2 border-[#0A0A0A] bg-white p-2.5">
              <p className="font-mono text-[10px] uppercase text-[#404040]">FAC</p>
              <p className="tabular-nums-mono text-sm font-bold">{formatInr(breakdown.fuelAdjustmentChargeInr, 2)}</p>
            </div>
            <div className="border-2 border-[#0A0A0A] bg-white p-2.5">
              <p className="font-mono text-[10px] uppercase text-[#404040]">Electricity Duty</p>
              <p className="tabular-nums-mono text-sm font-bold">{formatInr(breakdown.electricityDutyInr, 2)}</p>
            </div>
            <div className="border-2 border-[#0A0A0A] bg-[#FACC15] p-2.5">
              <p className="font-mono text-[10px] font-bold uppercase text-[#0A0A0A]">Estimated Total</p>
              <p className="tabular-nums-mono text-sm font-bold">{formatInr(breakdown.totalBillInr, 2)}</p>
            </div>
          </div>

          <p className="font-mono text-xs text-[#404040]">{breakdown.assumptionsNote}</p>
        </div>
      )}
    </section>
  );
}

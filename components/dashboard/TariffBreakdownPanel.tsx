"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react";
import {
  DEFAULT_DEMO_TARIFF,
  EDITABLE_ITEMIZED_TARIFF_TEMPLATE,
} from "@/lib/calculations/client-engine";
import { formatInr } from "@/lib/calculations/format";
import { INDIA_DISCOMS } from "@/lib/report/build-complaint-draft";
import {
  CONSUMER_CATEGORIES,
  DISCOM_NAMES_HI,
  type ConsumerCategory,
} from "@/lib/utilities/provider-profile";
import { useInvestigationStore } from "@/store/investigationStore";
import { useLanguageStore } from "@/store/languageStore";

export function TariffBreakdownPanel() {
  const [expanded, setExpanded] = useState(false);
  const tariffConfig = useInvestigationStore((s) => s.tariffConfig);
  const breakdown = useInvestigationStore((s) => s.currentTariffBreakdown);
  const setTariffConfig = useInvestigationStore((s) => s.setTariffConfig);
  const selectedDiscomId = useInvestigationStore((s) => s.selectedDiscomId);
  const consumerCategory = useInvestigationStore((s) => s.consumerCategory);
  const setProviderProfile = useInvestigationStore((s) => s.setProviderProfile);
  const lang = useLanguageStore((s) => s.lang);
  const hi = lang === "hi";
  const activeCategoryMeta = CONSUMER_CATEGORIES.find((c) => c.value === consumerCategory);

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
            {hi ? "कॉन्फ़िगरेबल टैरिफ विवरण" : "Configurable Tariff Breakdown"}
          </span>
          <span className="border-2 border-[#0A0A0A] bg-[#F4F1EA] px-2 py-0.5 font-mono text-[11px] font-bold">
            {tariffConfig.mode === "flat_demo"
              ? `${hi ? "समान दर" : "FLAT"} ₹${tariffConfig.flatRatePerKwh}/kWh`
              : `${hi ? "विस्तृत" : "ITEMIZED"} · ₹${breakdown.effectiveRatePerKwh.toFixed(2)}/kWh`}
          </span>
          <span className="font-mono text-[11px] text-[#404040]">
            {hi
              ? "(संपादन योग्य अनुमान — सभी शहरों/कंपनियों के लिए समान नहीं)"
              : "(Editable assumption — not universal to all of Mumbai)"}
          </span>
        </div>
        {expanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
      </button>

      {expanded && (
        <div className="border-t-2 border-[#0A0A0A] bg-[#F4F1EA] p-5 space-y-4">
          {/* Optional Electricity Provider (DISCOM) & Consumer Category */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-2 border-[#0A0A0A] bg-white p-3.5">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                {hi ? "बिजली कंपनी / DISCOM (वैकल्पिक)" : "Electricity Provider / DISCOM (Optional)"}
              </label>
              <select
                value={selectedDiscomId}
                onChange={(e) => setProviderProfile({ discomId: e.target.value })}
                className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
              >
                <option value="">
                  {hi ? "चयनित नहीं (बिल दर उपयोग करें)" : "Not specified (use bill rate)"}
                </option>
                {INDIA_DISCOMS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {hi ? DISCOM_NAMES_HI[d.id] ?? d.name : `${d.name} (${d.region})`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                {hi ? "कनेक्शन श्रेणी (वैकल्पिक)" : "Consumer Category (Optional)"}
              </label>
              <select
                value={consumerCategory}
                onChange={(e) =>
                  setProviderProfile({ consumerCategory: e.target.value as ConsumerCategory })
                }
                className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
              >
                {CONSUMER_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {hi ? cat.labelHi : cat.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <p className="sm:col-span-2 font-mono text-[11px] text-[#404040]">
              {hi
                ? `${activeCategoryMeta?.noteHi ?? ""} कंपनी या श्रेणी बदलने पर नीचे का संपादन योग्य टैरिफ टेम्पलेट, 3D मॉडल और बचत लैब की दर (₹${breakdown.effectiveRatePerKwh.toFixed(2)}/kWh) तुरंत अपडेट हो जाती है। अपलोड बिल की असली राशि नहीं बदलती।`
                : `${activeCategoryMeta?.noteEn ?? ""} Switching provider/category updates this editable tariff template and the active ₹/kWh rate (₹${breakdown.effectiveRatePerKwh.toFixed(2)}/kWh) across Digital Twin, Savings Lab, and Report — without altering actual uploaded bill totals.`}
            </p>
          </div>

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
              {hi ? "समान डेमो दर (₹10/kWh)" : "Flat Demo Rate (₹10/kWh)"}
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
              {hi ? "विस्तृत टैरिफ टेम्पलेट" : "Itemized Tariff Template"}
            </button>
          </div>

          {tariffConfig.mode === "flat_demo" ? (
            <div className="card-brutal max-w-xs p-3 bg-white">
              <label className="block font-mono text-[11px] font-bold uppercase text-[#404040]">
                {hi ? "डेमो दर (₹ / kWh)" : "Demo Rate (₹ / kWh)"}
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
                  {hi ? "ऊर्जा शुल्क (₹/kWh)" : "Energy Charge (₹/kWh)"}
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
                  {hi ? "फिक्स्ड शुल्क (₹ / 30 दिन)" : "Fixed Charge (₹ / 30d)"}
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
                  {hi ? "ईंधन समायोजन / FAC (₹/kWh)" : "FAC (₹/kWh)"}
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
                  {hi ? "बिजली कर / ड्यूटी (%)" : "Electricity Duty (%)"}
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
              <p className="font-mono text-[10px] uppercase text-[#404040]">
                {hi ? "ऊर्जा शुल्क" : "Energy Charge"}
              </p>
              <p className="tabular-nums-mono text-sm font-bold">{formatInr(breakdown.energyChargeInr, 2)}</p>
            </div>
            <div className="border-2 border-[#0A0A0A] bg-white p-2.5">
              <p className="font-mono text-[10px] uppercase text-[#404040]">
                {hi ? `फिक्स्ड (${breakdown.billingDays} दिन)` : `Fixed (${breakdown.billingDays}d)`}
              </p>
              <p className="tabular-nums-mono text-sm font-bold">{formatInr(breakdown.fixedChargeInr, 2)}</p>
            </div>
            <div className="border-2 border-[#0A0A0A] bg-white p-2.5">
              <p className="font-mono text-[10px] uppercase text-[#404040]">FAC</p>
              <p className="tabular-nums-mono text-sm font-bold">{formatInr(breakdown.fuelAdjustmentChargeInr, 2)}</p>
            </div>
            <div className="border-2 border-[#0A0A0A] bg-white p-2.5">
              <p className="font-mono text-[10px] uppercase text-[#404040]">
                {hi ? "बिजली ड्यूटी" : "Electricity Duty"}
              </p>
              <p className="tabular-nums-mono text-sm font-bold">{formatInr(breakdown.electricityDutyInr, 2)}</p>
            </div>
            <div className="border-2 border-[#0A0A0A] bg-[#FACC15] p-2.5">
              <p className="font-mono text-[10px] font-bold uppercase text-[#0A0A0A]">
                {hi ? "अनुमानित कुल" : "Estimated Total"}
              </p>
              <p className="tabular-nums-mono text-sm font-bold">{formatInr(breakdown.totalBillInr, 2)}</p>
            </div>
          </div>

          <p className="font-mono text-xs text-[#404040]">
            {hi && tariffConfig.mode === "flat_demo"
              ? `समान संपादन योग्य डेमो अनुमान (₹${tariffConfig.flatRatePerKwh}/kWh)। ऊर्जा शुल्क, फिक्स्ड शुल्क, FAC और बिजली ड्यूटी बदलने के लिए विस्तृत मोड चुनें। यह सभी DISCOM के लिए समान नहीं है।`
              : breakdown.assumptionsNote}
          </p>
        </div>
      )}
    </section>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, X, Zap, AlertTriangle } from "lucide-react";
import {
  computeEffectiveWatts,
  getBrandsForType,
  getSpecsForTypeAndBrand,
} from "@/lib/calculations/brand-catalog";
import { calculateApplianceEnergy } from "@/lib/calculations/appliance-energy";
import { formatInr } from "@/lib/calculations/format";
import { useSimulationStore } from "@/store/simulationStore";
import { useModalBehavior } from "@/lib/hooks/useModalBehavior";
import type { ApplianceType, BuildingConfig, RoomRecord } from "@/types";

interface AddCustomDeviceModalProps {
  open: boolean;
  onClose: () => void;
  rooms: RoomRecord[];
  commonAreas: BuildingConfig["commonAreas"];
  existingApplianceIds: string[];
  ratePerKwh?: number;
}

const APPLIANCE_TYPE_LABELS: Array<{ value: ApplianceType; label: string; defaultHours: number }> = [
  { value: "ac", label: "Air Conditioner", defaultHours: 8 },
  { value: "fan", label: "Ceiling Fan", defaultHours: 10 },
  { value: "led", label: "LED Light / Batten", defaultHours: 8 },
  { value: "tv", label: "Television", defaultHours: 4 },
  { value: "water_heater", label: "Water Heater / Geyser", defaultHours: 1 },
  { value: "refrigerator", label: "Refrigerator", defaultHours: 24 },
];

export function AddCustomDeviceModal({
  open,
  onClose,
  rooms,
  commonAreas,
  existingApplianceIds,
  ratePerKwh = 10,
}: AddCustomDeviceModalProps) {
  const customDevices = useSimulationStore((s) => s.customDevices);
  const addCustomDevices = useSimulationStore((s) => s.addCustomDevices);
  const removeCustomDevice = useSimulationStore((s) => s.removeCustomDevice);

  const [applianceType, setApplianceType] = useState<ApplianceType>("ac");
  const brands = useMemo(() => getBrandsForType(applianceType), [applianceType]);
  const [selectedBrand, setSelectedBrand] = useState<string>(() => brands[0] ?? "");

  const specs = useMemo(
    () => getSpecsForTypeAndBrand(applianceType, selectedBrand),
    [applianceType, selectedBrand]
  );
  const [selectedSpecId, setSelectedSpecId] = useState<string>(() => specs[0]?.id ?? "");

  const activeSpec = useMemo(
    () => specs.find((s) => s.id === selectedSpecId) ?? specs[0] ?? null,
    [specs, selectedSpecId]
  );

  const zoneOptions = useMemo(() => {
    const opts: Array<{
      key: string;
      label: string;
      zoneType: "room" | "common_area";
      zoneId: string;
      roomNumber?: string;
      floor: number;
    }> = [];
    for (const r of rooms) {
      opts.push({
        key: `room:${r.roomNumber}`,
        label: `Room ${r.roomNumber} (Floor ${r.floor})`,
        zoneType: "room",
        zoneId: r.id,
        roomNumber: r.roomNumber,
        floor: r.floor,
      });
    }
    for (const ca of commonAreas) {
      opts.push({
        key: `ca:${ca.id}`,
        label: `Common Area: ${ca.name} (Floor ${ca.floor})`,
        zoneType: "common_area",
        zoneId: ca.id,
        floor: ca.floor,
      });
    }
    if (opts.length === 0) {
      opts.push({
        key: "ca:general",
        label: "General Building Zone (Floor 1)",
        zoneType: "common_area",
        zoneId: "zone-general",
        floor: 1,
      });
    }
    return opts;
  }, [rooms, commonAreas]);

  const [selectedZoneKey, setSelectedZoneKey] = useState<string>(
    () => zoneOptions[0]?.key ?? "ca:general"
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [dailyHours, setDailyHours] = useState<number>(8);
  const [useManualOverride, setUseManualOverride] = useState<boolean>(false);
  const [manualWatts, setManualWatts] = useState<string>("");
  const [manualDuty, setManualDuty] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const nextBrands = getBrandsForType(applianceType);
    const nextBrand = nextBrands.includes(selectedBrand)
      ? selectedBrand
      : nextBrands[0] ?? "";
    if (nextBrand !== selectedBrand) {
      setSelectedBrand(nextBrand);
    }
  }, [applianceType, selectedBrand]);

  useEffect(() => {
    const nextSpecs = getSpecsForTypeAndBrand(applianceType, selectedBrand);
    if (nextSpecs.length > 0 && !nextSpecs.some((s) => s.id === selectedSpecId)) {
      setSelectedSpecId(nextSpecs[0].id);
    }
  }, [applianceType, selectedBrand, selectedSpecId]);

  useEffect(() => {
    if (activeSpec) {
      setManualWatts(String(activeSpec.ratedPowerWatts));
      setManualDuty(String(activeSpec.assumedDutyCycle));
    }
  }, [activeSpec]);

  useEffect(() => {
    if (!zoneOptions.some((z) => z.key === selectedZoneKey)) {
      setSelectedZoneKey(zoneOptions[0]?.key ?? "ca:general");
    }
  }, [zoneOptions, selectedZoneKey]);

  useModalBehavior(open, onClose);

  if (!open) return null;

  const parsedManualWatts = useManualOverride ? Number(manualWatts) : undefined;
  const parsedManualDuty = useManualOverride ? Number(manualDuty) : undefined;

  let previewRatedWatts = activeSpec?.ratedPowerWatts ?? 0;
  let previewDuty = activeSpec?.assumedDutyCycle ?? 1;
  let previewEffectiveWatts = activeSpec?.avgOperatingPowerWatts ?? 0;
  if (useManualOverride && activeSpec) {
    if (
      Number.isFinite(parsedManualWatts) &&
      (parsedManualWatts ?? 0) > 0 &&
      Number.isFinite(parsedManualDuty) &&
      (parsedManualDuty ?? 0) > 0 &&
      (parsedManualDuty ?? 0) <= 1
    ) {
      previewRatedWatts = parsedManualWatts!;
      previewDuty = parsedManualDuty!;
      previewEffectiveWatts = computeEffectiveWatts(previewRatedWatts, previewDuty);
    }
  }

  const previewDailyKwh =
    previewEffectiveWatts > 0
      ? calculateApplianceEnergy(previewEffectiveWatts, dailyHours, quantity)
      : 0;
  const previewMonthlyInr = previewDailyKwh * 30 * ratePerKwh;

  const handleAdd = () => {
    if (!activeSpec) {
      setErrorMsg("Select a valid brand and capacity/star specification.");
      return;
    }
    const zone =
      zoneOptions.find((z) => z.key === selectedZoneKey) ?? zoneOptions[0];
    if (useManualOverride) {
      if (!Number.isFinite(parsedManualWatts) || (parsedManualWatts ?? 0) <= 0) {
        setErrorMsg("Manual rated wattage must be a positive number.");
        return;
      }
      if (
        !Number.isFinite(parsedManualDuty) ||
        (parsedManualDuty ?? 0) <= 0 ||
        (parsedManualDuty ?? 0) > 1
      ) {
        setErrorMsg("Assumed duty cycle must be > 0 and <= 1.0.");
        return;
      }
    }

    try {
      setErrorMsg(null);
      addCustomDevices(
        {
          specId: activeSpec.id,
          brand: selectedBrand,
          quantity,
          zoneType: zone.zoneType,
          zoneId: zone.zoneId,
          ...(zone.roomNumber ? { roomNumber: zone.roomNumber } : {}),
          floor: zone.floor,
          dailyHours,
          ...(useManualOverride
            ? {
                manualRatedPowerWatts: parsedManualWatts,
                manualDutyCycle: parsedManualDuty,
              }
            : {}),
        },
        existingApplianceIds
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to add custom device.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Add Custom Branded Device"
    >
      <div
        className="card-brutal-hero flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden bg-[#F4F1EA]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-[#0A0A0A]" />
            <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
              Add Custom Device (Brand-Specific Rated Specs)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary p-1"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {/* 1. Type */}
            <div className="card-brutal bg-white p-3">
              <label
                htmlFor="dev-type"
                className="block font-mono text-[10px] font-bold uppercase text-[#404040]"
              >
                1. Device Type
              </label>
              <select
                id="dev-type"
                value={applianceType}
                onChange={(e) => {
                  const nextType = e.target.value as ApplianceType;
                  setApplianceType(nextType);
                  const meta = APPLIANCE_TYPE_LABELS.find(
                    (t) => t.value === nextType
                  );
                  if (meta) setDailyHours(meta.defaultHours);
                  setUseManualOverride(false);
                }}
                className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
              >
                {APPLIANCE_TYPE_LABELS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Company / Brand */}
            <div className="card-brutal bg-white p-3">
              <label
                htmlFor="dev-brand"
                className="block font-mono text-[10px] font-bold uppercase text-[#404040]"
              >
                2. Company / Brand
              </label>
              <select
                id="dev-brand"
                value={selectedBrand}
                onChange={(e) => {
                  setSelectedBrand(e.target.value);
                  setUseManualOverride(false);
                }}
                className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
              >
                {brands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Capacity / Star Rating */}
            <div className="card-brutal bg-white p-3 sm:col-span-2 lg:col-span-1">
              <label
                htmlFor="dev-spec"
                className="block font-mono text-[10px] font-bold uppercase text-[#404040]"
              >
                3. Capacity / Star Rating
              </label>
              <select
                id="dev-spec"
                value={activeSpec?.id ?? ""}
                onChange={(e) => {
                  setSelectedSpecId(e.target.value);
                  setUseManualOverride(false);
                }}
                className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
              >
                {specs.map((spec) => (
                  <option key={spec.id} value={spec.id}>
                    {spec.capacity} · {spec.energyRating} ({spec.ratedPowerWatts}W)
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Quantity */}
            <div className="card-brutal bg-white p-3">
              <label
                htmlFor="dev-qty"
                className="block font-mono text-[10px] font-bold uppercase text-[#404040]"
              >
                4. Quantity
              </label>
              <input
                id="dev-qty"
                type="number"
                min={1}
                max={50}
                step={1}
                value={quantity}
                onChange={(e) =>
                  setQuantity(Math.max(1, Math.min(50, Number(e.target.value) || 1)))
                }
                className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs font-bold tabular-nums"
              />
            </div>

            {/* 5. Room / Zone */}
            <div className="card-brutal bg-white p-3">
              <label
                htmlFor="dev-zone"
                className="block font-mono text-[10px] font-bold uppercase text-[#404040]"
              >
                5. Room / Zone
              </label>
              <select
                id="dev-zone"
                value={selectedZoneKey}
                onChange={(e) => setSelectedZoneKey(e.target.value)}
                className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
              >
                {zoneOptions.map((z) => (
                  <option key={z.key} value={z.key}>
                    {z.label}
                  </option>
                ))}
              </select>
            </div>

            {/* 6. Daily Hours */}
            <div className="card-brutal bg-white p-3">
              <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase text-[#404040]">
                <span>6. Daily Hours</span>
                <span className="border border-[#0A0A0A] bg-[#FACC15] px-1.5 py-0.5 text-[#0A0A0A]">
                  {dailyHours} hrs/d
                </span>
              </div>
              <input
                type="range"
                aria-label="Daily operating hours"
                min={0.5}
                max={24}
                step={0.5}
                value={dailyHours}
                onChange={(e) => setDailyHours(Number(e.target.value))}
                className="mt-2.5 w-full accent-[#3B82F6]"
              />
            </div>
          </div>

          {/* Selected Brand Spec + Optional Manual Nameplate Override */}
          {activeSpec && (
            <div className="card-brutal bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display text-xs font-bold uppercase">
                    {activeSpec.brand} — {activeSpec.modelSeries}
                  </p>
                  <p className="font-mono text-[11px] text-[#404040]">
                    {activeSpec.sourceReference}
                  </p>
                </div>
                <span
                  className={`border-2 border-[#0A0A0A] px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                    useManualOverride
                      ? "bg-[#FB923C] text-[#0A0A0A]"
                      : "bg-[#22C55E] text-[#0A0A0A]"
                  }`}
                >
                  {useManualOverride
                    ? "Editable Estimate"
                    : activeSpec.specSource}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono text-xs sm:grid-cols-4">
                <div className="border border-[#0A0A0A] bg-[#F4F1EA] p-2">
                  <span className="block text-[9px] uppercase text-[#404040]">
                    Rated Input
                  </span>
                  <strong>{previewRatedWatts} W</strong>
                </div>
                <div className="border border-[#0A0A0A] bg-[#F4F1EA] p-2">
                  <span className="block text-[9px] uppercase text-[#404040]">
                    Assumed Duty Cycle
                  </span>
                  <strong>{previewDuty}</strong>
                </div>
                <div className="border border-[#0A0A0A] bg-[#F4F1EA] p-2">
                  <span className="block text-[9px] uppercase text-[#404040]">
                    Avg Operating
                  </span>
                  <strong>{previewEffectiveWatts} W</strong>
                </div>
                <div className="border border-[#0A0A0A] bg-[#FFF3C4] p-2">
                  <span className="block text-[9px] uppercase text-[#404040]">
                    Est. Load ({quantity}×)
                  </span>
                  <strong>
                    {previewDailyKwh.toFixed(2)} kWh/d ({formatInr(previewMonthlyInr)}/mo)
                  </strong>
                </div>
              </div>

              <div className="border-t border-[#0A0A0A]/20 pt-3 space-y-2">
                <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-xs font-bold">
                  <input
                    type="checkbox"
                    checked={useManualOverride}
                    onChange={(e) => setUseManualOverride(e.target.checked)}
                    className="h-4 w-4 accent-[#0A0A0A]"
                  />
                  Override with physical nameplate / wattmeter reading
                </label>

                {useManualOverride && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="dev-manual-watts"
                        className="block font-mono text-[10px] font-bold uppercase text-[#404040]"
                      >
                        Measured / Nameplate Watts (W)
                      </label>
                      <input
                        id="dev-manual-watts"
                        type="number"
                        min={1}
                        max={25000}
                        step={1}
                        value={manualWatts}
                        onChange={(e) => setManualWatts(e.target.value)}
                        className="mt-1 w-full border-2 border-[#0A0A0A] px-2.5 py-1.5 font-mono text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="dev-manual-duty"
                        className="block font-mono text-[10px] font-bold uppercase text-[#404040]"
                      >
                        Assumed Duty Cycle (0.1 – 1.0)
                      </label>
                      <input
                        id="dev-manual-duty"
                        type="number"
                        min={0.05}
                        max={1}
                        step={0.05}
                        value={manualDuty}
                        onChange={(e) => setManualDuty(e.target.value)}
                        className="mt-1 w-full border-2 border-[#0A0A0A] px-2.5 py-1.5 font-mono text-xs font-bold"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-2 border-2 border-[#0A0A0A] bg-[#FF4D4D]/20 p-3 font-mono text-xs font-bold">
              <AlertTriangle className="h-4 w-4 text-[#FF4D4D]" />
              {errorMsg}
            </div>
          )}

          {/* Added Custom Devices List */}
          {customDevices.length > 0 && (
            <div className="card-brutal bg-white p-4 space-y-2">
              <p className="font-display text-xs font-bold uppercase">
                Added Custom Devices ({customDevices.length})
              </p>
              <div className="max-h-40 overflow-y-auto divide-y divide-[#0A0A0A]/20 border-2 border-[#0A0A0A]">
                {customDevices.map((d) => (
                  <div
                    key={d.appliance.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 font-mono text-xs"
                  >
                    <div>
                      <strong>
                        {d.appliance.brand} {d.appliance.capacity} ({d.appliance.energyRating})
                      </strong>{" "}
                      · {d.appliance.avgOperatingPowerWatts}W avg · {d.dailyHours} hrs/d ·{" "}
                      {d.appliance.roomNumber
                        ? `Room ${d.appliance.roomNumber}`
                        : d.appliance.zoneId}
                      <span className="ml-2 border border-[#0A0A0A] bg-[#F4F1EA] px-1 text-[10px]">
                        {d.specSource}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCustomDevice(d.appliance.id)}
                      className="btn-secondary p-1"
                      aria-label={`Remove ${d.appliance.id}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#FF4D4D]" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-[3px] border-[#0A0A0A] bg-white px-5 py-3">
          <span className="font-mono text-[11px] text-[#404040]">
            Strictly honors selected company/brand spec — never auto-swaps brands.
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary px-4 py-2 text-xs uppercase"
            >
              Done
            </button>
            <button
              type="button"
              onClick={handleAdd}
              className="btn-volt inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Add {quantity} Device{quantity > 1 ? "s" : ""}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

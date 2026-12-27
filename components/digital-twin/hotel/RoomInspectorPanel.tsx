"use client";

import { Power, X, Thermometer, Wind, Zap, RotateCcw } from "lucide-react";
import { ROOM_STATUS_COLORS, type SimulatedRoomSummary } from "@/lib/simulation/hotel-sim";
import { useSimulationStore } from "@/store/simulationStore";
import { useLanguageStore } from "@/store/languageStore";
import { SAVINGS_TWIN_STRINGS } from "@/lib/i18n/savings-twin-strings";
import { translateRoomStatusLabel } from "@/lib/i18n/dynamic-labels";
import { formatInr } from "@/lib/calculations/format";
import type { ReplacementOption } from "@/types";

interface RoomInspectorPanelProps {
  summary: SimulatedRoomSummary | null;
  selectedZone?: "RECEPTION" | "KITCHEN" | null;
  replacementOptions: ReplacementOption[];
  beeSetpointPctPerDegree: number;
  onClose: () => void;
}

export function RoomInspectorPanel({
  summary,
  selectedZone = null,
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
  const resetRoomOverrides = useSimulationStore((s) => s.resetRoomOverrides);
  const lang = useLanguageStore((s) => s.lang);
  const ins = SAVINGS_TWIN_STRINGS[lang].inspector;

  if (!summary && selectedZone) {
    const isReception = selectedZone === "RECEPTION";
    const hi = lang === "hi";
    return (
      <aside className="card-brutal flex flex-col overflow-hidden bg-white">
        <div
          style={{ backgroundColor: isReception ? "#FACC15" : "#FB923C" }}
          className="flex items-center justify-between border-b-2 border-[#0A0A0A] px-4 py-3"
        >
          <div>
            <p className="font-mono text-[10px] font-bold uppercase text-[#0A0A0A]">
              {ins.floorLabel} 1 · {hi ? "भूतल साझा क्षेत्र" : "Ground Common Area"}
            </p>
            <h2 className="font-display text-xl font-bold uppercase tracking-tight text-[#0A0A0A]">
              {isReception
                ? hi
                  ? "रिसेप्शन और लॉबी"
                  : "Reception & Lobby"
                : hi
                  ? "कमर्शियल किचन"
                  : "Commercial Kitchen"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary p-1.5"
            aria-label="Close zone inspector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4 font-mono text-xs">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-2.5">
              <p className="text-[10px] font-bold uppercase text-[#404040]">
                {hi ? "क्षेत्र प्रकार" : "Zone Type"}
              </p>
              <p className="mt-0.5 font-bold">
                {isReception
                  ? hi
                    ? "24/7 फ्रंट डेस्क"
                    : "24/7 Front Desk"
                  : hi
                    ? "भारी उपयोग क्षेत्र"
                    : "Heavy Service"}
              </p>
            </div>
            <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-2.5">
              <p className="text-[10px] font-bold uppercase text-[#404040]">
                {hi ? "सामान्य लोड" : "Typical Load"}
              </p>
              <p className="mt-0.5 font-bold">
                {isReception
                  ? hi
                    ? "~14–22 kWh/दिन"
                    : "~14–22 kWh/day"
                  : hi
                    ? "~28–45 kWh/दिन"
                    : "~28–45 kWh/day"}
              </p>
            </div>
          </div>

          <div className="border-2 border-[#0A0A0A] bg-[#FFFDF7] p-3">
            <p className="text-[10px] font-bold uppercase text-[#404040]">
              {hi ? "मुख्य उपकरण" : "Key Equipment"}
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] font-medium text-[#0A0A0A]">
              {isReception ? (
                hi ? (
                  <>
                    <li>लॉबी स्प्लिट AC और छत के पंखे</li>
                    <li>फ्रंट-डेस्क POS, राउटर और मॉनिटर (24 घंटे)</li>
                    <li>लॉबी और बाहरी साइनेज LED लाइटें</li>
                  </>
                ) : (
                  <>
                    <li>Lobby Split AC &amp; Ceiling Fans</li>
                    <li>Front-Desk POS, Router &amp; Monitor (24h)</li>
                    <li>Lobby &amp; Exterior Signage LEDs</li>
                  </>
                )
              ) : hi ? (
                <>
                  <li>डीप फ़्रीज़र और कमर्शियल फ्रिज (24 घंटे)</li>
                  <li>इंडक्शन / इलेक्ट्रिक फ्रायर / एस्प्रेसो मशीन</li>
                  <li>हाई-CFM किचन एग्ज़ॉस्ट हुड</li>
                </>
              ) : (
                <>
                  <li>Deep Freezer &amp; Commercial Fridge (24h)</li>
                  <li>Induction / Electric Fryer / Espresso Machine</li>
                  <li>High-CFM Kitchen Exhaust Hood</li>
                </>
              )}
            </ul>
          </div>

          <p className="text-[11px] text-[#404040]">
            {isReception
              ? hi
                ? "सुझाव: लॉबी AC को 24°C रखें और बाहरी साइनेज पर शाम से आधी रात का टाइमर लगाएं।"
                : "Tip: Set lobby AC to 24°C and put exterior signage on a dusk-to-midnight timer."
              : hi
                ? "सुझाव: फ़्रीज़र के कंडेनसर कॉइल साफ़ रखें और भारी हीटिंग उपकरण पीक घंटों से बाहर चलाएं।"
                : "Tip: Clean freezer condenser coils and stagger heavy heating appliances off peak hours."}
          </p>
        </div>
      </aside>
    );
  }

  if (!summary) {
    return (
      <aside className="card-brutal flex h-full flex-col justify-center bg-white p-6 text-center">
        <p className="font-display text-sm font-bold uppercase tracking-tight">
          {ins.emptyTitle}
        </p>
        <p className="mt-2 font-mono text-xs text-[#404040]">
          {ins.emptyDesc}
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
            {ins.floorLabel} {room.floor} · {room.hasAC ? ins.acDeluxe : ins.nonAc}
          </p>
          <h2 className="font-display text-xl font-bold uppercase tracking-tight text-[#0A0A0A]">
            {ins.roomLabel} {room.roomNumber}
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
            <p className="text-[10px] font-bold uppercase text-[#404040]">{ins.occupancyLabel}</p>
            <p className="mt-0.5 font-bold uppercase">
              {summary.occupied ? ins.occupied : ins.unoccupied}
            </p>
          </div>
          <div className="border-2 border-[#0A0A0A] bg-[#F4F1EA] p-2.5">
            <p className="text-[10px] font-bold uppercase text-[#404040]">{ins.statusLabel}</p>
            <p className="mt-0.5 text-[11px] font-bold">
              {translateRoomStatusLabel(summary.status, summary.statusLabel, lang)}
            </p>
          </div>
        </div>

        {/* Baseline vs Simulated Daily kWh */}
        <div className="grid grid-cols-2 gap-2.5 border-2 border-[#0A0A0A] bg-[#0A0A0A] p-3 text-white">
          <div>
            <p className="font-mono text-[10px] uppercase text-white/70">{ins.baselinePerDay}</p>
            <p className="tabular-nums-mono text-lg font-bold">{summary.baselineDailyKwh} kWh</p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase text-[#FACC15]">{ins.simulatedPerDay}</p>
            <p className="tabular-nums-mono text-lg font-bold text-[#FACC15]">
              {summary.simulatedDailyKwh} kWh
            </p>
          </div>
          {summary.dailySavingsKwh > 0 && (
            <div className="col-span-2 border-t border-white/20 pt-2 font-mono text-xs text-[#22C55E]">
              {ins.estSavingsPrefix} <strong>{summary.dailySavingsKwh} kWh/day</strong> ·{" "}
              <strong>{formatInr(summary.monthlySavingsInr)}/mo</strong> {ins.projectionSuffix}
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
                {ins.wallClockNote(summary.wallClockOnHours, summary.baselineAcHours)}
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
              {isAcShutdown ? ins.restoreAcBtn : ins.shutdownAcBtn}
            </button>

            <div>
              <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                <span>{ins.compressorHrs}</span>
                <span>{summary.simulatedAcHours} {ins.hrsUnit}</span>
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
                  {ins.setpointShift}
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
                {ins.beeNote(beeSetpointPctPerDegree)}
              </p>
            </div>

            <div>
              <label className="block font-mono text-[10px] font-bold uppercase text-[#404040]">
                {ins.quickCompareAc}
              </label>
              <select
                value={override.acOptionId ?? ""}
                onChange={(e) =>
                  setRoomAcOption(room.roomNumber, e.target.value || undefined)
                }
                className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2 py-1.5 font-mono text-xs font-bold"
              >
                <option value="">{ins.existingOption} {summary.acAppliance.brand} {summary.acAppliance.energyRating} ({summary.acAppliance.avgOperatingPowerWatts}W)</option>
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
            {ins.nonAcNote}
          </div>
        )}

        {/* Fan quick swap */}
        {summary.fanAppliance && fanOptions.length > 0 && (
          <div className="border-2 border-[#0A0A0A] bg-white p-3">
            <label className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#404040]">
              <Wind className="h-3.5 w-3.5" />
              {ins.ceilingFanUpgrade}
            </label>
            <select
              value={override.fanOptionId ?? ""}
              onChange={(e) =>
                setRoomFanOption(room.roomNumber, e.target.value || undefined)
              }
              className="mt-1 w-full border-2 border-[#0A0A0A] bg-white px-2 py-1.5 font-mono text-xs font-bold"
            >
              <option value="">{ins.existingOption} {summary.fanAppliance.brand} ({summary.fanAppliance.avgOperatingPowerWatts}W)</option>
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
            onClick={() => resetRoomOverrides(room.roomNumber)}
            className="btn-secondary w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs uppercase"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {ins.resetRoom(room.roomNumber)}
          </button>
        )}

        <p className="font-mono text-[10px] text-[#404040]">
          {ins.footerNote}
        </p>
      </div>
    </aside>
  );
}

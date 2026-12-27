"use client";

import { useRef, useState } from "react";
import { Upload, Download, AlertTriangle, CheckCircle2, X, RotateCcw } from "lucide-react";
import {
  SAMPLE_ROOM_CSV_TEMPLATE,
  buildDatasetFromRoomCsv,
  parseAndValidateRoomCsv,
  type ParsedRoomCsvResult,
} from "@/lib/csv/rooms-csv";
import { useSimulationStore } from "@/store/simulationStore";
import { useModalBehavior } from "@/lib/hooks/useModalBehavior";
import type { ReplacementOption } from "@/types";

interface RoomCsvUploadModalProps {
  open: boolean;
  onClose: () => void;
  targetBillLabel: string;
  actualBilledDailyKwh: number;
  replacementOptions: ReplacementOption[];
}

export function RoomCsvUploadModal({
  open,
  onClose,
  targetBillLabel,
  actualBilledDailyKwh,
  replacementOptions,
}: RoomCsvUploadModalProps) {
  const customBuilding = useSimulationStore((s) => s.customBuilding);
  const setCustomBuilding = useSimulationStore((s) => s.setCustomBuilding);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState("");
  const [parsed, setParsed] = useState<ParsedRoomCsvResult | null>(null);

  useModalBehavior(open, onClose);

  if (!open) return null;

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_ROOM_CSV_TEMPLATE], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "wattwise-sample-room-submeters.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const text = await file.text();
    setParsed(parseAndValidateRoomCsv(text));
  };

  const handleApply = () => {
    if (!parsed || !parsed.valid) return;
    const built = buildDatasetFromRoomCsv({
      records: parsed.records,
      fileName: fileName || "uploaded-rooms.csv",
      targetBillLabel,
      actualBilledDailyKwh,
      replacementOptions,
    });
    setCustomBuilding(built);
    setParsed(null);
    setFileName("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Upload Room-Level Submeter CSV"
    >
      <div
        className="card-brutal-hero flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden bg-[#F4F1EA]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-[3px] border-[#0A0A0A] bg-[#22C55E] px-5 py-3">
          <div className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-[#0A0A0A]" />
            <h2 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
              Upload Optional Room-Level / Submeter CSV
            </h2>
          </div>
          <button type="button" onClick={onClose} className="btn-secondary p-1" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="card-brutal flex flex-wrap items-center justify-between gap-3 bg-white p-4">
            <div>
              <p className="font-display text-xs font-bold uppercase">
                Upgrades Digital Twin → Real Uploaded Room Data
              </p>
              <p className="mt-1 font-mono text-[11px] text-[#404040]">
                Required: <strong>room_number, occupied</strong> (true/false/empty/vacant). Optional:{" "}
                <strong>floor, ac_hours, measured_kwh, ac_power_watts</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadSample}
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
            >
              <Download className="h-3.5 w-3.5" />
              Sample Room CSV
            </button>
          </div>

          <div className="card-brutal border-dashed border-[3px] bg-white p-6 text-center">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-volt inline-flex items-center gap-2 px-5 py-2.5 text-sm"
            >
              <Upload className="h-4 w-4" />
              {fileName ? `Replace: ${fileName}` : "Select Room CSV File"}
            </button>
            <p className="mt-2 font-mono text-[11px] text-[#404040]">
              Sample includes 8 rooms across 2 floors with Rooms <strong>103 & 202</strong> flagged as unoccupied with active AC.
            </p>
          </div>

          {parsed && !parsed.valid && (
            <div className="card-brutal border-t-[6px] border-t-[#FF4D4D] bg-white p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-display text-xs font-bold uppercase">
                <AlertTriangle className="h-4 w-4 text-[#FF4D4D]" />
                Validation Failed
              </div>
              <ul className="font-mono text-xs space-y-1">
                {parsed.issues.map((i, idx) => (
                  <li key={idx}>• Row {i.row} [{i.field}]: {i.message}</li>
                ))}
                {parsed.duplicates.map((d, idx) => (
                  <li key={`d-${idx}`}>• {d}</li>
                ))}
              </ul>
            </div>
          )}

          {parsed && parsed.valid && (
            <div className="card-brutal border-t-[6px] border-t-[#22C55E] bg-white p-4 space-y-3">
              <div className="flex items-center gap-2 font-display text-xs font-bold uppercase">
                <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
                {parsed.records.length} Rooms Validated — Preview
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                {Object.entries(parsed.mappedColumns).map(([canonical, source]) => (
                  <span key={canonical} className="border border-[#0A0A0A] bg-[#F4F1EA] px-1.5 py-0.5">
                    {source} → <strong>{canonical}</strong>
                  </span>
                ))}
              </div>
              <div className="overflow-x-auto border-2 border-[#0A0A0A]">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="border-b-2 border-[#0A0A0A] bg-[#F4F1EA] uppercase">
                    <tr>
                      <th className="px-2.5 py-1.5">Room</th>
                      <th className="px-2.5 py-1.5">Floor</th>
                      <th className="px-2.5 py-1.5">Occupied</th>
                      <th className="px-2.5 py-1.5 text-right">AC Hrs</th>
                      <th className="px-2.5 py-1.5 text-right">Measured kWh/d</th>
                      <th className="px-2.5 py-1.5">Flag</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.records.map((r) => {
                      const flagged = !r.occupied && r.acHours > 1;
                      return (
                        <tr
                          key={r.roomNumber}
                          className={`border-b border-[#0A0A0A]/20 last:border-b-0 ${
                            flagged ? "bg-[#FF4D4D]/20 font-bold" : ""
                          }`}
                        >
                          <td className="px-2.5 py-1.5">{r.roomNumber}</td>
                          <td className="px-2.5 py-1.5">F{r.floor}</td>
                          <td className="px-2.5 py-1.5">{r.occupied ? "YES" : "NO"}</td>
                          <td className="px-2.5 py-1.5 text-right">{r.acHours}</td>
                          <td className="px-2.5 py-1.5 text-right">
                            {r.measuredDailyKwh !== null ? r.measuredDailyKwh : "calc"}
                          </td>
                          <td className="px-2.5 py-1.5 text-[10px]">
                            {flagged ? "UNOCCUPIED AC" : "OK"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-[3px] border-[#0A0A0A] bg-white px-5 py-3">
          <div>
            {customBuilding && (
              <button
                type="button"
                onClick={() => {
                  setCustomBuilding(null);
                  onClose();
                }}
                className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore Demo Hotel
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn-secondary px-4 py-2 text-xs uppercase">
              Cancel
            </button>
            <button
              type="button"
              disabled={!parsed || !parsed.valid}
              onClick={handleApply}
              className="btn-volt px-5 py-2 text-xs disabled:opacity-40"
            >
              Apply to 3D Twin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

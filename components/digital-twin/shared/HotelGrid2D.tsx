"use client";

import { ROOM_STATUS_COLORS, type SimulatedRoomSummary } from "@/lib/simulation/hotel-sim";

interface HotelGrid2DProps {
  roomSummaries: SimulatedRoomSummary[];
  selectedFloor: number | null;
  selectedRoomNumber: string | null;
  heatmapEnabled: boolean;
  onSelectRoom: (roomNumber: string) => void;
}

/**
 * Dynamic 2D architectural floor-grid fallback matching Neubrutalist DESIGN.md tokens.
 * Supports ANY floor count and ANY rooms-per-floor automatically.
 */
export function HotelGrid2D({
  roomSummaries,
  selectedFloor,
  selectedRoomNumber,
  heatmapEnabled,
  onSelectRoom,
}: HotelGrid2DProps) {
  const allFloors = Array.from(new Set(roomSummaries.map((r) => r.room.floor))).sort(
    (a, b) => b - a
  );
  const floors = allFloors.filter((f) => !selectedFloor || f === selectedFloor);

  return (
    <div className="min-h-[580px] space-y-4 bg-[#F4F1EA] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-[#0A0A0A] bg-white px-3 py-2 font-mono text-[11px]">
        <span className="font-bold uppercase">2D Architectural Floor Grid</span>
        <span className="text-[#404040]">
          Click any of the {roomSummaries.length} rooms to inspect
        </span>
      </div>

      <div className="space-y-3">
        {floors.map((floorNum) => {
          const floorRooms = roomSummaries
            .filter((r) => r.room.floor === floorNum)
            .sort((a, b) => a.room.roomNumber.localeCompare(b.room.roomNumber));

          return (
            <div key={floorNum} className="card-brutal p-3 bg-white">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-display text-xs font-bold uppercase tracking-wider">
                  Floor {floorNum} {floorNum === 1 ? "· Ground" : ""}
                </span>
                <span className="font-mono text-[10px] text-[#404040]">
                  {floorRooms.length} rooms
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-8">
                {floorRooms.map((r) => {
                  const isSelected = selectedRoomNumber === r.room.roomNumber;
                  const bg = heatmapEnabled
                    ? ROOM_STATUS_COLORS[r.status]
                    : r.occupied
                      ? "#FFFFFF"
                      : "#E5E0D5";

                  return (
                    <button
                      key={r.room.id}
                      type="button"
                      onClick={() => onSelectRoom(r.room.roomNumber)}
                      style={{ backgroundColor: bg }}
                      className={`border-2 border-[#0A0A0A] p-2 text-left transition-all ${
                        isSelected
                          ? "shadow-[4px_4px_0px_#0A0A0A] ring-2 ring-[#0A0A0A] -translate-x-0.5 -translate-y-0.5"
                          : "hover:shadow-[2px_2px_0px_#0A0A0A]"
                      }`}
                    >
                      <p className="font-mono text-xs font-bold text-[#0A0A0A]">
                        {r.room.roomNumber}
                      </p>
                      <p className="font-mono text-[9px] font-bold uppercase text-[#0A0A0A]/80">
                        {r.occupied ? "OCC" : "EMPTY"}
                      </p>
                      <p className="tabular-nums-mono text-[10px] font-bold text-[#0A0A0A]">
                        {r.simulatedDailyKwh} kWh
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

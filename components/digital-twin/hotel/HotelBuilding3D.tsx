"use client";

import type { SimulatedRoomSummary } from "@/lib/simulation/hotel-sim";
import { Edges } from "@react-three/drei";
import { HotelFloor3D } from "./HotelFloor3D";

interface HotelBuilding3DProps {
  roomSummaries: SimulatedRoomSummary[];
  selectedFloor: number | null;
  explodeFloors: boolean;
  selectedRoomNumber: string | null;
  heatmapEnabled: boolean;
  showReception?: boolean;
  showKitchen?: boolean;
  onSelectRoom: (roomNumber: string) => void;
}

export function HotelBuilding3D({
  roomSummaries,
  selectedFloor,
  explodeFloors,
  selectedRoomNumber,
  heatmapEnabled,
  showReception = true,
  showKitchen = true,
  onSelectRoom,
}: HotelBuilding3DProps) {
  const floorNumbers = Array.from(new Set(roomSummaries.map((r) => r.room.floor))).sort(
    (a, b) => a - b
  );
  const maxFloor = floorNumbers.length > 0 ? Math.max(...floorNumbers) : 1;
  const maxRoomsOnFloor = Math.max(
    2,
    ...floorNumbers.map((f) => roomSummaries.filter((r) => r.room.floor === f).length)
  );
  const cols = Math.max(1, Math.ceil(maxRoomsOnFloor / 2));
  const slabWidth = Math.max(6.2, cols * 2.5 + 1.2);
  const baseWidth = slabWidth + 4.0;
  const spacing = explodeFloors ? 3.2 : 1.75;

  const visibleFloors = selectedFloor
    ? floorNumbers.filter((f) => f === selectedFloor)
    : floorNumbers;

  return (
    <group position={[0, -0.5, 0]}>
      {/* Dynamic Base Foundation Platform */}
      <mesh position={[0, -0.98, 0]}>
        <boxGeometry args={[baseWidth, 0.25, 10.2]} />
        <meshStandardMaterial color="#0A0A0A" roughness={0.95} metalness={0} />
      </mesh>

      {visibleFloors.map((floorNum) => {
        const floorRooms = roomSummaries.filter((r) => r.room.floor === floorNum);
        const yPos = selectedFloor ? 0.5 : (floorNum - 1) * spacing;
        return (
          <HotelFloor3D
            key={floorNum}
            floorNumber={floorNum}
            rooms={floorRooms}
            yPosition={yPos}
            selectedRoomNumber={selectedRoomNumber}
            heatmapEnabled={heatmapEnabled}
            isHighlighted={selectedFloor === floorNum}
            showReception={showReception}
            showKitchen={showKitchen}
            onSelectRoom={onSelectRoom}
          />
        );
      })}

      {/* Roof Slab when viewing full building */}
      {!selectedFloor && (
        <mesh position={[0, maxFloor * spacing - 0.72, 0]}>
          <boxGeometry args={[slabWidth + 0.4, 0.22, 8.0]} />
          <meshStandardMaterial color="#0A0A0A" roughness={0.95} metalness={0} flatShading />
          <Edges color="#FACC15" threshold={15} />
        </mesh>
      )}
    </group>
  );
}

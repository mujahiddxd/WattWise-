"use client";

import { Edges, Html } from "@react-three/drei";
import type { SimulatedRoomSummary } from "@/lib/simulation/hotel-sim";
import { HotelRoom3D } from "./HotelRoom3D";

interface HotelFloor3DProps {
  floorNumber: number;
  rooms: SimulatedRoomSummary[];
  yPosition: number;
  selectedRoomNumber: string | null;
  heatmapEnabled: boolean;
  isHighlighted: boolean;
  showReception?: boolean;
  showKitchen?: boolean;
  onSelectRoom: (roomNumber: string) => void;
}

export function HotelFloor3D({
  floorNumber,
  rooms,
  yPosition,
  selectedRoomNumber,
  heatmapEnabled,
  isHighlighted,
  showReception = true,
  showKitchen = true,
  onSelectRoom,
}: HotelFloor3DProps) {
  const sorted = [...rooms].sort((a, b) =>
    a.room.roomNumber.localeCompare(b.room.roomNumber)
  );

  // Dynamic layout for any roomsPerFloor (2..10)
  const cols = Math.max(1, Math.ceil(sorted.length / 2));
  const colSpacing = 2.5;
  const slabWidth = Math.max(6.2, cols * colSpacing + 1.2);
  const startX = -((cols - 1) * colSpacing) / 2;
  const wingOffset = slabWidth / 2 + 0.9;

  return (
    <group position={[0, yPosition, 0]}>
      {/* Dynamic Floor Slab */}
      <mesh position={[0, -0.76, 0]}>
        <boxGeometry args={[slabWidth, 0.18, 7.6]} />
        <meshStandardMaterial
          color={isHighlighted ? "#FACC15" : "#FFFFFF"}
          roughness={0.95}
          metalness={0}
          flatShading
        />
        <Edges color="#0A0A0A" threshold={15} />
      </mesh>

      {/* Central Corridor */}
      <mesh position={[0, -0.45, 0]}>
        <boxGeometry args={[slabWidth - 0.8, 0.45, 1.35]} />
        <meshStandardMaterial color="#E7E2D7" roughness={0.95} metalness={0} flatShading />
        <Edges color="#0A0A0A" threshold={15} />
      </mesh>

      {/* Ground floor common areas */}
      {floorNumber === 1 && showReception && (
        <>
          <mesh position={[-wingOffset, -0.1, 0]}>
            <boxGeometry args={[1.6, 1.2, 3.6]} />
            <meshStandardMaterial color="#FACC15" roughness={0.92} metalness={0} flatShading />
            <Edges color="#0A0A0A" threshold={15} />
          </mesh>
          <Html position={[-wingOffset, 0.9, 0]} center distanceFactor={28} style={{ pointerEvents: "none" }}>
            <div className="border-2 border-[#0A0A0A] bg-white px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase shadow-[2px_2px_0px_#0A0A0A]">
              RECEPTION
            </div>
          </Html>
        </>
      )}

      {floorNumber === 1 && showKitchen && (
        <>
          <mesh position={[wingOffset, -0.1, 0]}>
            <boxGeometry args={[1.6, 1.2, 3.6]} />
            <meshStandardMaterial color="#FB923C" roughness={0.92} metalness={0} flatShading />
            <Edges color="#0A0A0A" threshold={15} />
          </mesh>
          <Html position={[wingOffset, 0.9, 0]} center distanceFactor={28} style={{ pointerEvents: "none" }}>
            <div className="border-2 border-[#0A0A0A] bg-white px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase shadow-[2px_2px_0px_#0A0A0A]">
              KITCHEN
            </div>
          </Html>
        </>
      )}

      {/* Reusable Room Modules arranged across front & back rows */}
      {sorted.map((summary, idx) => {
        const isFront = idx < cols;
        const col = idx % cols;
        const x = startX + col * colSpacing;
        const z = isFront ? 2.1 : -2.1;
        return (
          <HotelRoom3D
            key={summary.room.id}
            summary={summary}
            position={[x, 0, z]}
            isSelected={selectedRoomNumber === summary.room.roomNumber}
            heatmapEnabled={heatmapEnabled}
            onSelect={onSelectRoom}
          />
        );
      })}
    </group>
  );
}

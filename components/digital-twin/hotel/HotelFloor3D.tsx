"use client";

import { Edges } from "@react-three/drei";
import type { SimulatedRoomSummary } from "@/lib/simulation/hotel-sim";
import { HotelRoom3D } from "./HotelRoom3D";
import { LabelSprite3D } from "./LabelSprite3D";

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
        <group>
          <mesh
            position={[-wingOffset, -0.1, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectRoom("RECEPTION");
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
            }}
          >
            <boxGeometry args={[1.6, 1.2, 3.6]} />
            <meshStandardMaterial
              color={selectedRoomNumber === "RECEPTION" ? "#FEF08A" : "#FACC15"}
              emissive={selectedRoomNumber === "RECEPTION" ? "#FACC15" : "#000000"}
              emissiveIntensity={selectedRoomNumber === "RECEPTION" ? 0.25 : 0}
              roughness={0.92}
              metalness={0}
              flatShading
            />
            <Edges
              color={selectedRoomNumber === "RECEPTION" ? "#FFFFFF" : "#0A0A0A"}
              threshold={15}
            />
          </mesh>
          <LabelSprite3D
            text="RECEPTION"
            position={[-wingOffset, 1.0, 0]}
            bgColor={selectedRoomNumber === "RECEPTION" ? "#FACC15" : "#FFFFFF"}
            scale={[1.85, 0.56, 1]}
          />
        </group>
      )}

      {floorNumber === 1 && showKitchen && (
        <group>
          <mesh
            position={[wingOffset, -0.1, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectRoom("KITCHEN");
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
            }}
          >
            <boxGeometry args={[1.6, 1.2, 3.6]} />
            <meshStandardMaterial
              color={selectedRoomNumber === "KITCHEN" ? "#FDBA74" : "#FB923C"}
              emissive={selectedRoomNumber === "KITCHEN" ? "#FB923C" : "#000000"}
              emissiveIntensity={selectedRoomNumber === "KITCHEN" ? 0.25 : 0}
              roughness={0.92}
              metalness={0}
              flatShading
            />
            <Edges
              color={selectedRoomNumber === "KITCHEN" ? "#FFFFFF" : "#0A0A0A"}
              threshold={15}
            />
          </mesh>
          <LabelSprite3D
            text="KITCHEN"
            position={[wingOffset, 1.0, 0]}
            bgColor={selectedRoomNumber === "KITCHEN" ? "#FB923C" : "#FFFFFF"}
            scale={[1.7, 0.56, 1]}
          />
        </group>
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

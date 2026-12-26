"use client";

import { useEffect, useState } from "react";
import { Edges, RoundedBox } from "@react-three/drei";
import { ROOM_STATUS_COLORS, type SimulatedRoomSummary } from "@/lib/simulation/hotel-sim";
import { LabelSprite3D } from "./LabelSprite3D";

interface HotelRoom3DProps {
  summary: SimulatedRoomSummary;
  position: [number, number, number];
  isSelected: boolean;
  heatmapEnabled: boolean;
  onSelect: (roomNumber: string) => void;
}

export function HotelRoom3D({
  summary,
  position,
  isSelected,
  heatmapEnabled,
  onSelect,
}: HotelRoom3DProps) {
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "auto";
    };
  }, []);

  const baseColor = heatmapEnabled
    ? ROOM_STATUS_COLORS[summary.status]
    : summary.occupied
      ? "#F5EFE6"
      : "#E8DFD1";

  const showLabel = isSelected || hovered || summary.status === "anomaly";
  const labelBg = isSelected
    ? "#FACC15"
    : summary.status === "anomaly"
      ? "#FF4D4D"
      : "#FFFFFF";
  const labelText = `${summary.room.roomNumber}${summary.status === "anomaly" ? " !" : ""}`;

  return (
    <group position={position}>
      {/* Beveled Architectural Room Module */}
      <RoundedBox
        args={[2.1, 1.35, 2.2]}
        radius={0.04}
        smoothness={3}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect(summary.room.roomNumber);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
        scale={isSelected ? [1.04, 1.06, 1.04] : hovered ? [1.02, 1.03, 1.02] : [1, 1, 1]}
      >
        <meshStandardMaterial color={baseColor} roughness={0.78} metalness={0.04} />
        {(isSelected || hovered) && (
          <Edges color="#0A0A0A" threshold={15} lineWidth={isSelected ? 3 : 1.5} />
        )}
      </RoundedBox>

      {/* Stylized AC outdoor condenser unit on rooms with AC */}
      {summary.room.hasAC && (
        <RoundedBox
          args={[0.52, 0.3, 0.16]}
          radius={0.02}
          smoothness={2}
          castShadow
          position={[0.66, 0.34, 1.15]}
        >
          <meshStandardMaterial
            color={summary.simulatedAcHours > 0 ? "#E2E8F0" : "#475569"}
            roughness={0.5}
            metalness={0.25}
          />
        </RoundedBox>
      )}

      {/* Tall Colonial Window with Dark-Green Shutters & Balcony Balustrade */}
      <mesh position={[-0.32, 0.08, 1.11]}>
        <boxGeometry args={[0.88, 0.86, 0.04]} />
        <meshStandardMaterial color="#FAF7F2" roughness={0.7} />
      </mesh>
      <mesh position={[-0.32, 0.08, 1.135]}>
        <boxGeometry args={[0.74, 0.72, 0.02]} />
        <meshStandardMaterial
          color={summary.occupied ? "#FDE68A" : "#334155"}
          emissive={summary.occupied ? "#F59E0B" : "#000000"}
          emissiveIntensity={summary.occupied ? 0.25 : 0}
          roughness={0.15}
          metalness={0.35}
        />
      </mesh>
      {/* Window Mullions */}
      <mesh position={[-0.32, 0.08, 1.15]}>
        <boxGeometry args={[0.04, 0.72, 0.02]} />
        <meshStandardMaterial color="#FAF7F2" roughness={0.7} />
      </mesh>
      <mesh position={[-0.32, 0.08, 1.15]}>
        <boxGeometry args={[0.74, 0.04, 0.02]} />
        <meshStandardMaterial color="#FAF7F2" roughness={0.7} />
      </mesh>
      {/* Colonial Side Shutters */}
      {[-0.86, 0.22].map((sx, idx) => (
        <mesh key={idx} position={[sx, 0.08, 1.125]}>
          <boxGeometry args={[0.18, 0.84, 0.03]} />
          <meshStandardMaterial color="#1E4D3B" roughness={0.8} />
        </mesh>
      ))}

      {/* Colonial Balcony Ledge & Balustrade Rail */}
      <RoundedBox
        args={[2.02, 0.09, 0.24]}
        radius={0.02}
        smoothness={2}
        position={[0, -0.58, 1.18]}
      >
        <meshStandardMaterial color="#FAF7F2" roughness={0.75} />
      </RoundedBox>
      <mesh position={[0, -0.4, 1.27]}>
        <boxGeometry args={[1.96, 0.04, 0.04]} />
        <meshStandardMaterial color="#FAF7F2" roughness={0.7} />
      </mesh>
      {[-0.85, -0.42, 0, 0.42, 0.85].map((bx, idx) => (
        <mesh key={idx} position={[bx, -0.48, 1.27]}>
          <boxGeometry args={[0.04, 0.16, 0.04]} />
          <meshStandardMaterial color="#FAF7F2" roughness={0.7} />
        </mesh>
      ))}

      {showLabel && (
        <LabelSprite3D
          text={labelText}
          position={[0, 1.1, 0]}
          bgColor={labelBg}
          scale={[1.45, 0.5, 1]}
        />
      )}
    </group>
  );
}

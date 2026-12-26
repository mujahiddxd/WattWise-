"use client";

import { useEffect, useState } from "react";
import { Edges } from "@react-three/drei";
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
      ? "#FFFFFF"
      : "#E5E0D5";

  const showLabel = isSelected || hovered || summary.status === "anomaly";
  const labelBg = isSelected
    ? "#FACC15"
    : summary.status === "anomaly"
      ? "#FF4D4D"
      : "#FFFFFF";
  const labelText = `${summary.room.roomNumber}${summary.status === "anomaly" ? " !" : ""}`;

  return (
    <group position={position}>
      {/* Main Room Box (reusable stylized architectural block) */}
      <mesh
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
        <boxGeometry args={[2.1, 1.35, 2.2]} />
        <meshStandardMaterial
          color={baseColor}
          roughness={0.92}
          metalness={0}
          flatShading
        />
        <Edges color="#0A0A0A" threshold={15} lineWidth={isSelected ? 3 : 1} />
      </mesh>

      {/* Stylized AC outdoor/wall unit indicator block on rooms with AC */}
      {summary.room.hasAC && (
        <mesh position={[0.65, 0.35, 1.15]}>
          <boxGeometry args={[0.55, 0.32, 0.16]} />
          <meshStandardMaterial
            color={summary.simulatedAcHours > 0 ? "#FFFFFF" : "#404040"}
            roughness={0.9}
            metalness={0}
            flatShading
          />
          <Edges color="#0A0A0A" threshold={15} />
        </mesh>
      )}

      {/* Room window strip */}
      <mesh position={[-0.35, 0.1, 1.12]}>
        <boxGeometry args={[0.8, 0.5, 0.05]} />
        <meshStandardMaterial color="#0A0A0A" roughness={0.9} metalness={0} />
      </mesh>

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

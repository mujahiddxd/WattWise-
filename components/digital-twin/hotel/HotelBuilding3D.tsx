"use client";

import { RoundedBox } from "@react-three/drei";
import type { SimulatedRoomSummary } from "@/lib/simulation/hotel-sim";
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

function Tree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.09, 0.14, 0.9, 10]} />
        <meshStandardMaterial color="#5C4033" roughness={0.95} />
      </mesh>
      <mesh castShadow position={[0, 1.15, 0]}>
        <dodecahedronGeometry args={[0.55, 1]} />
        <meshStandardMaterial color="#2E7D32" roughness={0.85} />
      </mesh>
      <mesh castShadow position={[0.25, 0.95, 0.18]}>
        <dodecahedronGeometry args={[0.38, 1]} />
        <meshStandardMaterial color="#388E3C" roughness={0.85} />
      </mesh>
      <mesh castShadow position={[-0.22, 1.0, -0.15]}>
        <dodecahedronGeometry args={[0.35, 1]} />
        <meshStandardMaterial color="#1B5E20" roughness={0.85} />
      </mesh>
    </group>
  );
}

function Car({
  position,
  color,
  rotationY = 0,
}: {
  position: [number, number, number];
  color: string;
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Lower body */}
      <RoundedBox args={[1.9, 0.42, 0.92]} radius={0.08} smoothness={3} castShadow position={[0, 0.3, 0]}>
        <meshStandardMaterial color={color} roughness={0.25} metalness={0.45} />
      </RoundedBox>
      {/* Cabin */}
      <RoundedBox args={[1.05, 0.36, 0.8]} radius={0.08} smoothness={3} castShadow position={[-0.08, 0.64, 0]}>
        <meshStandardMaterial color="#1E293B" roughness={0.12} metalness={0.35} />
      </RoundedBox>
      {/* Wheels */}
      {[
        [-0.58, 0.16, 0.46],
        [0.58, 0.16, 0.46],
        [-0.58, 0.16, -0.46],
        [0.58, 0.16, -0.46],
      ].map(([wx, wy, wz], idx) => (
        <mesh key={idx} position={[wx, wy, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.1, 16]} />
          <meshStandardMaterial color="#111827" roughness={0.85} />
        </mesh>
      ))}
      {/* Headlights */}
      {[-0.28, 0.28].map((hz, idx) => (
        <mesh key={idx} position={[0.96, 0.32, hz]}>
          <boxGeometry args={[0.04, 0.1, 0.18]} />
          <meshStandardMaterial color="#FEF08A" emissive="#FACC15" emissiveIntensity={0.6} />
        </mesh>
      ))}
    </group>
  );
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
  const baseWidth = slabWidth + 4.4;
  const siteWidth = baseWidth + 12;
  const spacing = explodeFloors ? 3.2 : 1.75;
  const roofY = maxFloor * spacing - 0.72;

  const visibleFloors = selectedFloor
    ? floorNumbers.filter((f) => f === selectedFloor)
    : floorNumbers;

  const dashPositions = Array.from(
    { length: 9 },
    (_, i) => -siteWidth / 2 + 2 + i * ((siteWidth - 4) / 8)
  );

  return (
    <group position={[0, -0.5, 0]}>
      {/* Landscaped Ground Lot */}
      <mesh receiveShadow position={[0, -1.18, 2.0]}>
        <boxGeometry args={[siteWidth, 0.12, 20.0]} />
        <meshStandardMaterial color="#D6D3CB" roughness={0.95} metalness={0} />
      </mesh>

      {/* Lawn Strips flanking driveway */}
      {[-siteWidth / 4 - 1.2, siteWidth / 4 + 1.2].map((gx, i) => (
        <mesh key={i} receiveShadow position={[gx, -1.11, 3.6]}>
          <boxGeometry args={[siteWidth / 2 - 3.0, 0.04, 3.2]} />
          <meshStandardMaterial color="#86EFAC" roughness={0.92} metalness={0} />
        </mesh>
      ))}

      {/* Sidewalk & Curb */}
      <mesh receiveShadow position={[0, -1.07, 5.1]}>
        <boxGeometry args={[siteWidth, 0.12, 1.8]} />
        <meshStandardMaterial color="#E5E7EB" roughness={0.9} metalness={0} />
      </mesh>

      {/* Asphalt Road */}
      <mesh receiveShadow position={[0, -1.1, 8.0]}>
        <boxGeometry args={[siteWidth, 0.08, 4.0]} />
        <meshStandardMaterial color="#334155" roughness={0.88} metalness={0.05} />
      </mesh>

      {/* Road Lane Markings */}
      {dashPositions.map((dx, i) => (
        <mesh key={i} position={[dx, -1.05, 8.0]}>
          <boxGeometry args={[1.3, 0.02, 0.12]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.7} />
        </mesh>
      ))}

      {/* Crosswalk Stripes in front of Hotel Driveway */}
      {[-1.2, -0.6, 0, 0.6, 1.2].map((cx, i) => (
        <mesh key={i} position={[cx, -1.05, 6.45]}>
          <boxGeometry args={[0.32, 0.02, 0.9]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.7} />
        </mesh>
      ))}

      {/* Driveway Apron */}
      <mesh receiveShadow position={[0, -1.04, 4.9]}>
        <boxGeometry args={[3.6, 0.04, 2.4]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.85} />
      </mesh>

      {/* Cars on the Road */}
      <Car position={[-5.2, -1.05, 7.1]} color="#2563EB" rotationY={0} />
      <Car position={[4.6, -1.05, 8.9]} color="#DC2626" rotationY={Math.PI} />

      {/* Trees & Streetlamps */}
      {[-7.5, -4.0, 4.0, 7.5].map((tx, idx) => (
        <Tree key={idx} position={[tx, -1.08, 4.4]} />
      ))}
      {[-6.0, 6.0].map((lx, idx) => (
        <group key={idx} position={[lx, -1.02, 5.75]}>
          <mesh castShadow position={[0, 1.05, 0]}>
            <cylinderGeometry args={[0.05, 0.08, 2.1, 10]} />
            <meshStandardMaterial color="#1E293B" roughness={0.5} metalness={0.5} />
          </mesh>
          <mesh position={[0, 2.1, 0.22]}>
            <boxGeometry args={[0.24, 0.08, 0.5]} />
            <meshStandardMaterial color="#FEF9C3" emissive="#FACC15" emissiveIntensity={0.7} />
          </mesh>
        </group>
      ))}

      {/* Colonial Stone Podium & Front Steps */}
      <RoundedBox args={[baseWidth, 0.28, 9.4]} radius={0.05} smoothness={3} receiveShadow position={[0, -0.98, 0]}>
        <meshStandardMaterial color="#8D7B68" roughness={0.9} metalness={0.04} />
      </RoundedBox>
      {/* Grand Entrance Steps */}
      {[0, 1, 2].map((s) => (
        <mesh key={s} receiveShadow position={[0, -1.04 + s * 0.06, 4.45 - s * 0.28]}>
          <boxGeometry args={[3.8 - s * 0.2, 0.08, 0.36]} />
          <meshStandardMaterial color="#D6CFC2" roughness={0.85} />
        </mesh>
      ))}

      {/* Colonial Grand Portico (4 White Columns + Triangular Pediment Gable) */}
      {(!selectedFloor || selectedFloor === 1) && (
        <group position={[0, -0.12, 3.85]}>
          {/* Portico Roof Entablature */}
          <RoundedBox args={[4.4, 0.24, 1.65]} radius={0.03} smoothness={3} castShadow position={[0, 0.72, 0]}>
            <meshStandardMaterial color="#FAF7F2" roughness={0.75} />
          </RoundedBox>
          {/* Triangular Colonial Pediment above Entrance */}
          <mesh castShadow position={[0, 1.15, 0.65]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.1, 2.2, 0.35, 3]} />
            <meshStandardMaterial color="#9A3B3B" roughness={0.82} />
          </mesh>
          {/* Warm Entrance Chandelier / Sconce Glow */}
          <mesh position={[0, 0.58, 0.2]}>
            <boxGeometry args={[3.2, 0.04, 0.9]} />
            <meshStandardMaterial color="#FEF08A" emissive="#FDE047" emissiveIntensity={0.6} />
          </mesh>
          {/* 4 White Colonial Columns */}
          {[-1.85, -0.75, 0.75, 1.85].map((px) => (
            <group key={px} position={[px, -0.1, 0.58]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.1, 0.12, 1.56, 14]} />
                <meshStandardMaterial color="#FAF7F2" roughness={0.55} />
              </mesh>
              <mesh position={[0, -0.76, 0]}>
                <boxGeometry args={[0.3, 0.12, 0.3]} />
                <meshStandardMaterial color="#E7E0D3" roughness={0.8} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* White Colonial Corner Pilasters / Columns */}
      {!selectedFloor &&
        !explodeFloors &&
        [-slabWidth / 2 + 0.16, slabWidth / 2 - 0.16].map((cx) =>
          [-3.68, 3.68].map((cz) => (
            <mesh
              key={`${cx}-${cz}`}
              castShadow
              position={[cx, (roofY - 0.85) / 2, cz]}
            >
              <boxGeometry args={[0.3, roofY + 0.85, 0.3]} />
              <meshStandardMaterial color="#FAF7F2" roughness={0.75} />
            </mesh>
          ))
        )}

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

      {/* Colonial Terracotta Hipped Roof + White Cornice Eaves */}
      {!selectedFloor && (
        <group position={[0, roofY, 0]}>
          {/* White Overhanging Cornice */}
          <RoundedBox args={[slabWidth + 0.8, 0.2, 8.5]} radius={0.03} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial color="#FAF7F2" roughness={0.75} />
          </RoundedBox>
          {/* Pitched Terracotta Roof */}
          <mesh castShadow position={[0, 1.05, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[Math.max(slabWidth, 8.4) * 0.72, 2.0, 4]} />
            <meshStandardMaterial color="#9A3B3B" roughness={0.82} metalness={0.04} />
          </mesh>
          {/* Roof Cupola / Dormer Accent */}
          <RoundedBox args={[1.6, 0.65, 1.6]} radius={0.04} smoothness={3} castShadow position={[0, 1.75, 0]}>
            <meshStandardMaterial color="#FAF7F2" roughness={0.75} />
          </RoundedBox>
          <mesh castShadow position={[0, 2.35, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[1.35, 0.75, 4]} />
            <meshStandardMaterial color="#7C2D12" roughness={0.8} />
          </mesh>
        </group>
      )}
    </group>
  );
}

"use client";

import { Component, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import type { SimulatedRoomSummary } from "@/lib/simulation/hotel-sim";
import { HotelBuilding3D } from "./HotelBuilding3D";
import { CameraController } from "./CameraController";

class WebGlErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface HotelSceneProps {
  roomSummaries: SimulatedRoomSummary[];
  selectedFloor: number | null;
  explodeFloors: boolean;
  selectedRoomNumber: string | null;
  heatmapEnabled: boolean;
  cameraResetTick: number;
  showReception?: boolean;
  showKitchen?: boolean;
  onSelectRoom: (roomNumber: string) => void;
  fallback2D: ReactNode;
}

export function HotelScene({
  roomSummaries,
  selectedFloor,
  explodeFloors,
  selectedRoomNumber,
  heatmapEnabled,
  cameraResetTick,
  showReception = true,
  showKitchen = true,
  onSelectRoom,
  fallback2D,
}: HotelSceneProps) {
  return (
    <WebGlErrorBoundary fallback={fallback2D}>
      <div className="h-[580px] w-full bg-[#F4F1EA]">
        <Canvas
          camera={{ position: [16, 12, 18], fov: 38, near: 0.1, far: 150 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, powerPreference: "default" }}
        >
          {/* Bright Neubrutalist architectural canvas matching page background */}
          <color attach="background" args={["#F4F1EA"]} />

          {/* Crisp flat lighting — no dark sci-fi glow or heavy shadows */}
          <ambientLight intensity={1.05} />
          <directionalLight position={[14, 22, 16]} intensity={0.9} />
          <directionalLight position={[-12, 10, -10]} intensity={0.35} />

          <HotelBuilding3D
            roomSummaries={roomSummaries}
            selectedFloor={selectedFloor}
            explodeFloors={explodeFloors}
            selectedRoomNumber={selectedRoomNumber}
            heatmapEnabled={heatmapEnabled}
            showReception={showReception}
            showKitchen={showKitchen}
            onSelectRoom={onSelectRoom}
          />

          <CameraController
            selectedFloor={selectedFloor}
            explodeFloors={explodeFloors}
            cameraResetTick={cameraResetTick}
          />
        </Canvas>
      </div>
    </WebGlErrorBoundary>
  );
}

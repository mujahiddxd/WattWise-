"use client";

import { Component, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, Sky } from "@react-three/drei";
import { ACESFilmicToneMapping } from "three";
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
      <div className="h-[580px] w-full bg-[#DCE8F5]">
        <Canvas
          shadows
          camera={{ position: [17, 11.5, 20], fov: 38, near: 0.1, far: 180 }}
          dpr={[1, 1.5]}
          gl={{
            antialias: true,
            toneMapping: ACESFilmicToneMapping,
            toneMappingExposure: 1.02,
          }}
        >
          <Sky sunPosition={[20, 14, 16]} turbidity={3.5} rayleigh={0.75} />

          {/* Procedural PBR reflection environment (no external HDRI fetch) */}
          <Environment resolution={128}>
            <Lightformer
              form="rect"
              intensity={2.2}
              color="#ffffff"
              position={[12, 16, 10]}
              scale={[18, 10, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.1}
              color="#bae6fd"
              position={[-14, 8, -10]}
              scale={[20, 10, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={0.6}
              color="#e7e2d7"
              position={[0, -6, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[30, 30, 1]}
            />
          </Environment>

          <hemisphereLight args={["#dbeafe", "#d6d3cb", 0.6]} />
          <directionalLight
            castShadow
            position={[16, 24, 18]}
            intensity={1.35}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-left={-18}
            shadow-camera-right={18}
            shadow-camera-top={18}
            shadow-camera-bottom={-18}
            shadow-bias={-0.0005}
          />
          <directionalLight position={[-14, 10, -12]} intensity={0.4} color="#e0f2fe" />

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

          <ContactShadows
            position={[0, -1.61, 1.5]}
            opacity={0.35}
            scale={38}
            blur={2.2}
            far={14}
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

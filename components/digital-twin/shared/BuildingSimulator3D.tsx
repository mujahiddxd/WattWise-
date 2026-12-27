"use client";

import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  RoundedBox,
  Sky,
} from "@react-three/drei";
import { ACESFilmicToneMapping } from "three";
import {
  useWebGlSupport,
  WebGlErrorBoundary,
} from "@/components/digital-twin/shared/WebGlGuard";

interface BuildingSimulator3DProps {
  reductionPct: number;
  floors?: number;
}

function getLoadPalette(reductionPct: number) {
  if (reductionPct >= 15) {
    return {
      windowColor: "#86EFAC",
      emissive: "#22C55E",
      emissiveIntensity: 0.25,
      roofAccent: "#22C55E",
    };
  }
  if (reductionPct >= 5) {
    return {
      windowColor: "#FDE68A",
      emissive: "#FACC15",
      emissiveIntensity: 0.25,
      roofAccent: "#FACC15",
    };
  }
  return {
    windowColor: "#FCA5A5",
    emissive: "#FF4D4D",
    emissiveIntensity: 0.35,
    roofAccent: "#FF4D4D",
  };
}

export function BuildingSimulator3D({
  reductionPct,
  floors = 3,
}: BuildingSimulator3DProps) {
  const webglSupported = useWebGlSupport();
  const [contextLost, setContextLost] = useState(false);
  const palette = getLoadPalette(reductionPct);
  const clampedFloors = Math.max(1, Math.min(6, floors));

  const fallback2D = (
    <div className="flex h-[460px] w-full flex-col items-center justify-center gap-3 bg-[#DCE8F5] p-6 text-center">
      <p className="font-display text-base font-bold uppercase text-[#0A0A0A]">
        2D Building Load Preview ({clampedFloors} Floors)
      </p>
      <p className="font-mono text-xs text-[#404040]">
        Simulated reduction: -{reductionPct}% · WebGL 3D view unavailable on this browser.
      </p>
    </div>
  );

  if (webglSupported === false || contextLost) {
    return fallback2D;
  }

  if (webglSupported === null) {
    return (
      <div className="flex h-[460px] w-full items-center justify-center bg-[#DCE8F5] font-mono text-xs font-bold uppercase text-[#0A0A0A]">
        Initializing 3D Simulator...
      </div>
    );
  }

  return (
    <WebGlErrorBoundary fallback={fallback2D}>
      <div className="relative h-[460px] w-full bg-[#DCE8F5]">
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-full border-2 border-[#0A0A0A] bg-white/90 px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A]">
          Drag to rotate · Scroll to zoom
        </div>
        <Canvas
          shadows
          camera={{ position: [11, 8, 13], fov: 38, near: 0.1, far: 120 }}
          dpr={[1, 1.5]}
          gl={{
            antialias: true,
            toneMapping: ACESFilmicToneMapping,
            toneMappingExposure: 1.02,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener(
              "webglcontextlost",
              (e) => {
                e.preventDefault();
                setContextLost(true);
              },
              { once: true }
            );
          }}
        >
        <Sky sunPosition={[16, 12, 14]} turbidity={3.5} rayleigh={0.75} />

        <Environment resolution={128}>
          <Lightformer
            form="rect"
            intensity={2.0}
            color="#ffffff"
            position={[10, 14, 10]}
            scale={[16, 10, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.8}
            color="#bae6fd"
            position={[-12, 6, -8]}
            scale={[16, 10, 1]}
            target={[0, 0, 0]}
          />
        </Environment>

        <hemisphereLight args={["#dbeafe", "#d6d3cb", 0.6]} />
        <directionalLight
          castShadow
          position={[12, 18, 14]}
          intensity={1.3}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />

        <group position={[0, -1.2, 0]}>
          {/* Ground & Road */}
          <mesh receiveShadow position={[0, -0.06, 1.2]}>
            <boxGeometry args={[18, 0.12, 14]} />
            <meshStandardMaterial color="#D6D3CB" roughness={0.95} />
          </mesh>
          <mesh receiveShadow position={[0, 0.01, 5.2]}>
            <boxGeometry args={[18, 0.05, 3.2]} />
            <meshStandardMaterial color="#334155" roughness={0.9} />
          </mesh>
          {[-6, -3, 0, 3, 6].map((dx) => (
            <mesh key={dx} position={[dx, 0.04, 5.2]}>
              <boxGeometry args={[1.2, 0.02, 0.12]} />
              <meshStandardMaterial color="#F8FAFC" />
            </mesh>
          ))}

          {/* Trees */}
          {[-5.2, 5.2].map((tx) => (
            <group key={tx} position={[tx, 0, 2.6]}>
              <mesh castShadow position={[0, 0.45, 0]}>
                <cylinderGeometry args={[0.09, 0.14, 0.9, 10]} />
                <meshStandardMaterial color="#5C4033" roughness={0.95} />
              </mesh>
              <mesh castShadow position={[0, 1.15, 0]}>
                <dodecahedronGeometry args={[0.6, 1]} />
                <meshStandardMaterial color="#2E7D32" roughness={0.85} />
              </mesh>
            </group>
          ))}

          {/* Whole-Building Podium */}
          <RoundedBox
            args={[7.4, 0.28, 5.2]}
            radius={0.05}
            smoothness={3}
            receiveShadow
            position={[0, 0.14, 0]}
          >
            <meshStandardMaterial color="#64748B" roughness={0.85} />
          </RoundedBox>

          {/* Stacked Whole-Building Floors */}
          {Array.from({ length: clampedFloors }, (_, i) => {
            const y = 0.9 + i * 1.28;
            return (
              <group key={i} position={[0, y, 0]}>
                <RoundedBox
                  args={[6.6, 1.15, 4.4]}
                  radius={0.05}
                  smoothness={3}
                  castShadow
                  receiveShadow
                >
                  <meshStandardMaterial color="#F5EFE6" roughness={0.82} />
                </RoundedBox>

                {/* Glowing Load-Status Glass Ribbon */}
                {[-2.0, 0, 2.0].map((wx) => (
                  <mesh key={wx} position={[wx, 0.05, 2.21]}>
                    <boxGeometry args={[1.35, 0.56, 0.04]} />
                    <meshStandardMaterial
                      color={palette.windowColor}
                      emissive={palette.emissive}
                      emissiveIntensity={palette.emissiveIntensity}
                      roughness={0.2}
                      metalness={0.3}
                    />
                  </mesh>
                ))}
              </group>
            );
          })}

          {/* Roof & Energy Status Beacon */}
          <group position={[0, 0.9 + clampedFloors * 1.28 - 0.45, 0]}>
            <RoundedBox
              args={[7.0, 0.22, 4.8]}
              radius={0.04}
              smoothness={3}
              castShadow
            >
              <meshStandardMaterial color="#1E293B" roughness={0.8} />
            </RoundedBox>
            <RoundedBox
              args={[2.4, 0.28, 1.4]}
              radius={0.04}
              smoothness={3}
              position={[0, 0.22, 0]}
            >
              <meshStandardMaterial
                color={palette.roofAccent}
                emissive={palette.emissive}
                emissiveIntensity={0.4}
                roughness={0.35}
              />
            </RoundedBox>
          </group>
        </group>

        <ContactShadows position={[0, -1.25, 1]} opacity={0.35} scale={24} blur={2.2} far={10} />
        <OrbitControls
          enablePan={false}
          minDistance={8}
          maxDistance={24}
          maxPolarAngle={Math.PI / 2 - 0.06}
        />
        </Canvas>
      </div>
    </WebGlErrorBoundary>
  );
}

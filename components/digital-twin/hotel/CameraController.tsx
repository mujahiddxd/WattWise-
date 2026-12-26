"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

interface CameraControllerProps {
  selectedFloor: number | null;
  explodeFloors: boolean;
  cameraResetTick: number;
}

const DEFAULT_POS = new THREE.Vector3(16, 12, 18);
const DEFAULT_TARGET = new THREE.Vector3(0, 3.2, 0);

export function CameraController({
  selectedFloor,
  explodeFloors,
  cameraResetTick,
}: CameraControllerProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const desiredPosRef = useRef<THREE.Vector3>(DEFAULT_POS.clone());
  const desiredTargetRef = useRef<THREE.Vector3>(DEFAULT_TARGET.clone());
  const animatingRef = useRef(false);

  useEffect(() => {
    if (selectedFloor) {
      desiredPosRef.current.set(11, 8.5, 13);
      desiredTargetRef.current.set(0, 0.5, 0);
    } else if (explodeFloors) {
      desiredPosRef.current.set(19, 15, 22);
      desiredTargetRef.current.set(0, 5.5, 0);
    } else {
      desiredPosRef.current.copy(DEFAULT_POS);
      desiredTargetRef.current.copy(DEFAULT_TARGET);
    }
    animatingRef.current = true;
  }, [selectedFloor, explodeFloors, cameraResetTick]);

  useFrame((_state, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;
    const step = Math.min(1, delta * 5);
    camera.position.lerp(desiredPosRef.current, step);
    controlsRef.current.target.lerp(desiredTargetRef.current, step);
    controlsRef.current.update();
    if (camera.position.distanceTo(desiredPosRef.current) < 0.08) {
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.08}
      minDistance={8}
      maxDistance={42}
      maxPolarAngle={Math.PI / 2 - 0.05}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}

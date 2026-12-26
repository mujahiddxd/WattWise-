"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Edges } from "@react-three/drei";
import { CanvasTexture, Group, MathUtils, SRGBColorSpace } from "three";

type Props = { readingKwh: number; open: boolean; still: boolean; onToggle: () => void };

const INK = "#0A0A0A";

function useDialTexture(value: number) {
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 720;
    c.height = 900;
    const g = c.getContext("2d")!;
    const text = (t: string, x: number, y: number, font: string, color = INK) => {
      g.fillStyle = color;
      g.font = font;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(t, x, y);
    };
    g.fillStyle = "#FFFDF7";
    g.fillRect(0, 0, 720, 900);
    g.lineWidth = 8;
    g.strokeRect(20, 20, 680, 860);
    text("WATTWISE", 360, 90, "bold 64px sans-serif");
    text("Single display demo meter", 360, 145, "28px sans-serif");
    String(value).padStart(5, "0").split("").forEach((digit, i) => {
      g.fillStyle = INK;
      g.fillRect(90 + i * 110, 200, 100, 140);
      text(digit, 140 + i * 110, 272, "bold 100px monospace", "#FFFFFF");
    });
    text("kWh", 360, 380, "bold 40px sans-serif");
    g.fillStyle = "#E7E2D6";
    g.fillRect(70, 430, 580, 340);
    for (let x = 90; x <= 630; x += 30) g.fillRect(x, 785, 4, x % 90 === 0 ? 30 : 18);
    text("SYNTHETIC DATA · NOT A REAL METER", 360, 850, "bold 28px monospace");
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [value]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function Block({ size, position, color }: {
  size: [number, number, number];
  position: [number, number, number];
  color: string;
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
      <Edges color={INK} />
    </mesh>
  );
}

function Meter({ readingKwh, open, still, onToggle }: Props) {
  const root = useRef<Group>(null);
  const hinge = useRef<Group>(null);
  const disc = useRef<Group>(null);
  const dial = useDialTexture(readingKwh);

  useFrame(({ pointer }, dt) => {
    if (!root.current || !hinge.current || !disc.current) return;
    const target = open ? -1.6 : 0;
    hinge.current.rotation.y = still
      ? target
      : MathUtils.damp(hinge.current.rotation.y, target, 5, dt);
    if (still) {
      root.current.rotation.y = 0;
      return;
    }
    disc.current.rotation.y += dt * (open ? 0.4 : 3);
    root.current.rotation.y = MathUtils.damp(
      root.current.rotation.y, open ? 0 : pointer.x * 0.25, 4, dt);
  });

  return (
    <group ref={root} position={[0, 0.35, 0]} onClick={(e) => { e.stopPropagation(); onToggle(); }}>
      <Block size={[2.4, 3, 0.6]} position={[0, 0, 0]} color="#F4F1EA" />

      <mesh position={[0, 0, 0.31]}>
        <planeGeometry args={[2.16, 2.7]} />
        <meshBasicMaterial map={dial} />
      </mesh>

      {/* terminal block, screws and wires */}
      <Block size={[2, 0.45, 0.5]} position={[0, -1.72, 0]} color="#2D333B" />
      {["#FF4D4D", "#FACC15", "#2563EB", "#22C55E"].map((color, i) => (
        <group key={color} position={[-0.66 + i * 0.44, 0, 0]}>
          <Block size={[0.12, 0.7, 0.12]} position={[0, -2.28, 0]} color={color} />
          <Block size={[0.2, 0.2, 0.1]} position={[0, -1.72, 0.28]} color="#C9CDD2" />
        </group>
      ))}

      {/* spinning disc with a red mark */}
      <group position={[0, -0.5, 0.53]} rotation={[1.2, 0, 0]}>
        <group ref={disc}>
          <mesh>
            <cylinderGeometry args={[0.6, 0.6, 0.08, 48]} />
            <meshStandardMaterial color="#C9CDD2" />
            <Edges color={INK} />
          </mesh>
          <Block size={[0.14, 0.04, 0.25]} position={[0, 0.05, 0.45]} color="#FF4D4D" />
        </group>
      </group>

      {/* cover, hinged on its left edge */}
      <group ref={hinge} position={[-1.2, 0, 0.85]}>
        <group position={[1.2, 0, 0]}>
          <Block size={[2.4, 0.18, 0.06]} position={[0, 1.41, 0]} color="#FACC15" />
          <Block size={[2.4, 0.18, 0.06]} position={[0, -1.41, 0]} color="#FACC15" />
          <Block size={[0.18, 2.64, 0.06]} position={[-1.11, 0, 0]} color="#FACC15" />
          <Block size={[0.18, 2.64, 0.06]} position={[1.11, 0, 0]} color="#FACC15" />
          <mesh>
            <planeGeometry args={[2.04, 2.64]} />
            <meshStandardMaterial color="#BFE3FF" transparent opacity={0.2} depthWrite={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export default function MeterScene(props: Props) {
  return (
    <Canvas flat camera={{ position: [0, 0, 10], fov: 30 }} dpr={[1, 1.5]}>
      <ambientLight intensity={2} />
      <directionalLight position={[3, 4, 5]} intensity={1.2} />
      <Meter {...props} />
    </Canvas>
  );
}

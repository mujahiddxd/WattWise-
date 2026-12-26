"use client";

import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

interface LabelSprite3DProps {
  text: string;
  position: [number, number, number];
  bgColor?: string;
  textColor?: string;
  scale?: [number, number, number];
}

/**
 * Pure Three.js sprite badge rendered onto a CanvasTexture.
 * Avoids @react-three/drei <Html> DOM appendChild/removeChild mutations that
 * cause React 19 / Next.js 15 `Node.removeChild` runtime errors on unmount.
 */
export function LabelSprite3D({
  text,
  position,
  bgColor = "#FFFFFF",
  textColor = "#0A0A0A",
  scale = [1.5, 0.52, 1],
}: LabelSprite3DProps) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 88;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Hard Neubrutalist drop shadow
      ctx.fillStyle = "#0A0A0A";
      ctx.fillRect(14, 14, 232, 62);

      // Badge fill + crisp 4px border
      ctx.fillStyle = bgColor;
      ctx.fillRect(8, 8, 232, 62);
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#0A0A0A";
      ctx.strokeRect(8, 8, 232, 62);

      // Centered label text
      ctx.fillStyle = textColor;
      ctx.font = "bold 30px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 124, 40, 212);
    }

    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [text, bgColor, textColor]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <sprite position={position} scale={scale} renderOrder={10}>
      <spriteMaterial map={texture} transparent depthTest={false} depthWrite={false} />
    </sprite>
  );
}

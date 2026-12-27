"use client";

const MAX_DIMENSION_PX = 2200;
const RESIZE_THRESHOLD_BYTES = 1_500_000;

/**
 * Downscales large phone/camera raster images client-side (JPEG/PNG/WEBP) while preserving
 * readability for meter digits and regional text, keeping uploads fast and within 10 MB.
 * PDFs and HEIC/HEIF photos are forwarded untouched for server-side Gemini Vision handling.
 */
export async function prepareBillFileForUpload(file: File): Promise<File> {
  const mime = file.type.trim().toLowerCase();
  const isCanvasImage =
    mime === "image/jpeg" || mime === "image/jpg" || mime === "image/png" || mime === "image/webp";
  if (!isCanvasImage || file.size <= RESIZE_THRESHOLD_BYTES) {
    return file;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Failed to decode uploaded image"));
        el.src = objectUrl;
      });

      const maxSide = Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height);
      if (maxSide <= 0) return file;

      const scale = maxSide > MAX_DIMENSION_PX ? MAX_DIMENSION_PX / maxSide : 1;
      const targetW = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
      const targetH = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.9)
      );
      if (!blob || blob.size >= file.size) {
        return file;
      }

      const baseName = file.name.replace(/\.[^.]+$/, "") || "camera-bill";
      return new File([blob], `${baseName}.jpg`, {
        type: "image/jpeg",
        lastModified: Date.now(),
      });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}

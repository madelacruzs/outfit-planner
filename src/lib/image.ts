"use client";

export type BackgroundProgress = (fraction: number) => void;

/**
 * Removes the photo background entirely in the browser (no uploads to third parties).
 * The ML model (~40 MB) is downloaded once from the IMG.LY CDN and cached by the browser.
 */
export async function removeImageBackground(file: Blob, onProgress?: BackgroundProgress): Promise<Blob> {
  const { removeBackground } = await import("@imgly/background-removal");
  const progressByKey = new Map<string, number>();
  return removeBackground(file, {
    model: "isnet_quint8",
    output: { format: "image/png" },
    progress: (key, current, total) => {
      if (!onProgress || !total) return;
      progressByKey.set(key, current / total);
      const values = [...progressByKey.values()];
      onProgress(values.reduce((a, b) => a + b, 0) / values.length);
    },
  });
}

/**
 * Normalizes orientation, crops transparent margins, downsizes and encodes as WebP.
 */
export async function prepareImage(blob: Blob, maxSize = 1000): Promise<Blob> {
  const bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
  const crop = transparentBounds(bitmap) ?? { x: 0, y: 0, w: bitmap.width, h: bitmap.height };

  const pad = Math.round(Math.max(crop.w, crop.h) * 0.04);
  const sx = Math.max(0, crop.x - pad);
  const sy = Math.max(0, crop.y - pad);
  const sw = Math.min(bitmap.width - sx, crop.w + pad * 2);
  const sh = Math.min(bitmap.height - sy, crop.h + pad * 2);

  const scale = Math.min(1, maxSize / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Tu navegador no permite procesar imágenes.");
  ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (out) => (out ? resolve(out) : reject(new Error("No se pudo procesar la imagen."))),
      "image/webp",
      0.85,
    ),
  );
}

/** Bounding box of non-transparent pixels, or null if the image has no transparency. */
function transparentBounds(bitmap: ImageBitmap) {
  const sample = 400;
  const scale = Math.min(1, sample / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(bitmap, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  let transparent = false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const alpha = data[(y * w + x) * 4 + 3];
      if (alpha < 16) {
        transparent = true;
        continue;
      }
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (!transparent || maxX < 0) return null;
  return {
    x: Math.floor(minX / scale),
    y: Math.floor(minY / scale),
    w: Math.ceil((maxX - minX + 1) / scale),
    h: Math.ceil((maxY - minY + 1) / scale),
  };
}

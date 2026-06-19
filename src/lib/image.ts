/**
 * Image pipeline.
 *
 * Camera photos can be 5–12&nbsp;MB each, which would blow through IndexedDB
 * quotas fast. We downscale every capture to a sensible full-resolution JPEG
 * plus a small thumbnail so grids stay snappy and storage stays lean — the
 * "simplicity" promise extends to not making the user think about any of this.
 */

const FULL_MAX_EDGE = 1600;
const THUMB_MAX_EDGE = 480;
const FULL_QUALITY = 0.82;
const THUMB_QUALITY = 0.7;

export interface ProcessedImage {
  full: Blob;
  thumb: Blob;
  width: number;
  height: number;
  bytes: number;
}

function fit(
  width: number,
  height: number,
  maxEdge: number,
): { w: number; h: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { w: width, h: height };
  const scale = maxEdge / longest;
  return { w: Math.round(width * scale), h: Math.round(height * scale) };
}

async function toBitmap(source: Blob): Promise<ImageBitmap> {
  // `imageOrientation: "from-image"` respects EXIF so portrait phone shots
  // don't come out sideways.
  try {
    return await createImageBitmap(source, { imageOrientation: "from-image" });
  } catch {
    // Safari fallback without the orientation option.
    return await createImageBitmap(source);
  }
}

function draw(bitmap: ImageBitmap, w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, w, h);
  return canvas;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Encoding failed"))),
      type,
      quality,
    );
  });
}

export async function processImage(source: Blob): Promise<ProcessedImage> {
  const bitmap = await toBitmap(source);
  const { width, height } = bitmap;

  const fullSize = fit(width, height, FULL_MAX_EDGE);
  const thumbSize = fit(width, height, THUMB_MAX_EDGE);

  const fullCanvas = draw(bitmap, fullSize.w, fullSize.h);
  const thumbCanvas = draw(bitmap, thumbSize.w, thumbSize.h);
  bitmap.close?.();

  const [full, thumb] = await Promise.all([
    canvasToBlob(fullCanvas, "image/jpeg", FULL_QUALITY),
    canvasToBlob(thumbCanvas, "image/jpeg", THUMB_QUALITY),
  ]);

  return {
    full,
    thumb,
    width: fullSize.w,
    height: fullSize.h,
    bytes: full.size,
  };
}

/** Convert a data URL (from the live camera canvas) into a Blob. */
export function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  return fetch(dataUrl).then((r) => r.blob());
}

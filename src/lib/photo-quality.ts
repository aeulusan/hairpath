// Client-side photo quality checks: brightness + sharpness (Laplacian variance).
// Runs on a downscaled canvas so it is fast on phones. These are soft warnings —
// the user may proceed anyway. Roadmap: add MediaPipe FaceLandmarker for
// face-presence and head-pose validation per angle.

export interface PhotoQuality {
  brightness: number; // 0-255 mean luma
  sharpness: number; // Laplacian variance on grayscale
  warnings: string[];
}

const SAMPLE_WIDTH = 256;

export async function assessPhotoQuality(file: File): Promise<PhotoQuality> {
  const bitmap = await loadBitmap(file);
  const scale = SAMPLE_WIDTH / bitmap.width;
  const width = SAMPLE_WIDTH;
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { brightness: 128, sharpness: 999, warnings: [] };
  ctx.drawImage(bitmap, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);

  // Grayscale
  const gray = new Float32Array(width * height);
  let lumaSum = 0;
  for (let i = 0; i < width * height; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = luma;
    lumaSum += luma;
  }
  const brightness = lumaSum / (width * height);

  // Laplacian variance (4-neighbour kernel), skipping borders
  let lapSum = 0;
  let lapSqSum = 0;
  let count = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const lap =
        gray[i - 1] + gray[i + 1] + gray[i - width] + gray[i + width] - 4 * gray[i];
      lapSum += lap;
      lapSqSum += lap * lap;
      count++;
    }
  }
  const mean = lapSum / count;
  const sharpness = lapSqSum / count - mean * mean;

  const warnings: string[] = [];
  if (brightness < 50) {
    warnings.push("This photo looks too dark — try facing a window or brighter light.");
  } else if (brightness > 225) {
    warnings.push("This photo looks overexposed — avoid direct flash or harsh light.");
  }
  if (sharpness < 30) {
    warnings.push("This photo looks blurry — hold the phone steady and tap to focus.");
  }
  return { brightness, sharpness, warnings };
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file);
    } catch {
      // fall through to <img> decode
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

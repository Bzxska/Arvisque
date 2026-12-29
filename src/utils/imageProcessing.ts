/**
 * Client-side image compression and interactive background removal using HTML5 Canvas.
 * Keeps encoded data URLs safely under Firestore's 600KB field limit.
 */

const MAX_FIRESTORE_DATAURL_CHARS = 520_000;

export function encodeTransparentCanvasCompact(canvas: HTMLCanvasElement): string {
  // Prefer WebP with alpha if supported & compact; fallback / downscale until safely < 520KB
  let working = canvas;
  for (let step = 0; step < 4; step++) {
    const webp = working.toDataURL('image/webp', 0.88 - step * 0.08);
    if (webp.startsWith('data:image/webp') && webp.length <= MAX_FIRESTORE_DATAURL_CHARS) {
      return webp;
    }
    const png = working.toDataURL('image/png');
    if (png.length <= MAX_FIRESTORE_DATAURL_CHARS) {
      return png;
    }
    const nextW = Math.max(240, Math.round(working.width * 0.78));
    const nextH = Math.max(240, Math.round(working.height * 0.78));
    const resized = document.createElement('canvas');
    resized.width = nextW;
    resized.height = nextH;
    const rctx = resized.getContext('2d');
    if (!rctx) break;
    rctx.drawImage(working, 0, 0, nextW, nextH);
    working = resized;
  }
  return working.toDataURL('image/webp', 0.72);
}

export async function compressImageFile(
  file: File,
  maxDimension = 960,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Зураг уншихад алдаа гарлаа.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Зургийн формат дэмжигдэхгүй байна.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context олдсонгүй.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const isPngOrWebp = file.type === 'image/png' || file.type === 'image/webp';
        if (isPngOrWebp) {
          resolve(encodeTransparentCanvasCompact(canvas));
          return;
        }
        let out = canvas.toDataURL('image/jpeg', quality);
        if (out.length > MAX_FIRESTORE_DATAURL_CHARS) {
          out = canvas.toDataURL('image/jpeg', 0.65);
        }
        resolve(out);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b), mime, quality);
  });
}

export async function compressImageToBlob(
  file: File,
  maxDimension = 1280,
  quality = 0.85
): Promise<{ blob: Blob; contentType: string; ext: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Зураг уншихад алдаа гарлаа.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onerror = () => reject(new Error('Зургийн формат дэмжигдэхгүй байна.'));
    el.onload = () => resolve(el);
    el.src = dataUrl;
  });

  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context олдсонгүй.');
  ctx.drawImage(img, 0, 0, width, height);

  const isAlphaFormat = file.type === 'image/png' || file.type === 'image/webp';
  if (isAlphaFormat) {
    const webpBlob = await canvasToBlob(canvas, 'image/webp', 0.9);
    if (webpBlob && webpBlob.type === 'image/webp') {
      return { blob: webpBlob, contentType: 'image/webp', ext: 'webp' };
    }
    const pngBlob = await canvasToBlob(canvas, 'image/png');
    if (pngBlob) {
      return { blob: pngBlob, contentType: 'image/png', ext: 'png' };
    }
  }

  const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
  if (jpgBlob) {
    return { blob: jpgBlob, contentType: 'image/jpeg', ext: 'jpg' };
  }

  return { blob: file, contentType: file.type || 'image/jpeg', ext: 'jpg' };
}

export function dataUrlToBlob(
  dataUrl: string
): { blob: Blob; contentType: string; ext: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const contentType = match[1] || 'image/png';
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const ext = contentType.includes('webp')
    ? 'webp'
    : contentType.includes('jpeg') || contentType.includes('jpg')
    ? 'jpg'
    : 'png';
  return {
    blob: new Blob([bytes], { type: contentType }),
    contentType,
    ext,
  };
}

export interface BgRemovalOptions {
  tolerance: number; // 8..130
  feather: number; // 0..40
  removeInteriorHoles: boolean;
  samplePoints?: { x: number; y: number }[]; // pixel coordinates in source canvas
}

function drawLoadedImageToCanvas(img: HTMLImageElement, maxDim: number) {
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas context олдсонгүй.');
  ctx.drawImage(img, 0, 0, w, h);
  const originalData = ctx.getImageData(0, 0, w, h);
  return { canvas, originalData };
}

export async function loadImageOntoCanvas(
  imageSrc: string,
  maxDim = 760
): Promise<{ canvas: HTMLCanvasElement; originalData: ImageData }> {
  try {
    return await new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onerror = () =>
        reject(new Error('Зургийг ачаалж чадсангүй.'));
      img.onload = () => {
        try {
          resolve(drawLoadedImageToCanvas(img, maxDim));
        } catch (err) {
          reject(err);
        }
      };
      img.src = imageSrc;
    });
  } catch {
    if (/^https?:\/\//i.test(imageSrc)) {
      try {
        const res = await fetch(imageSrc, { mode: 'cors' });
        if (res.ok) {
          const blob = await res.blob();
          const objUrl = URL.createObjectURL(blob);
          try {
            return await new Promise((resolve, reject) => {
              const img = new Image();
              img.onerror = () => reject(new Error('Зургийг уншиж чадсангүй.'));
              img.onload = () => {
                try {
                  resolve(drawLoadedImageToCanvas(img, maxDim));
                } catch (err) {
                  reject(err);
                }
              };
              img.src = objUrl;
            });
          } finally {
            URL.revokeObjectURL(objUrl);
          }
        }
      } catch {
        // fall through to clear user error below
      }
    }
    throw new Error(
      'Зургийг ачаалж чадсангүй (CORS эсвэл буруу линк). Зургаа файл хэлбэрээр хуулж оруулна уу.'
    );
  }
}

/**
 * Pure pixel-level background removal on an ImageData copy.
 * Supports corner auto-sampling, user-clicked color samples, edge feathering,
 * and optional enclosed interior hole removal.
 */
export function computeBackgroundRemovedImageData(
  sourceData: ImageData,
  options: BgRemovalOptions
): ImageData {
  const { width: w, height: h, data: src } = sourceData;
  const out = new ImageData(new Uint8ClampedArray(src), w, h);
  const data = out.data;

  // Build list of background reference RGB colors
  const samples: [number, number, number][] = [];
  if (options.samplePoints && options.samplePoints.length > 0) {
    for (const pt of options.samplePoints) {
      const px = Math.max(0, Math.min(w - 1, Math.round(pt.x)));
      const py = Math.max(0, Math.min(h - 1, Math.round(pt.y)));
      const idx = (py * w + px) * 4;
      if (src[idx + 3] > 20) {
        samples.push([src[idx], src[idx + 1], src[idx + 2]]);
      }
    }
  }

  if (samples.length === 0) {
    // Sample 4 corners + edge midpoints for robust backdrop detection
    const autoCoords = [
      [2, 2],
      [w - 3, 2],
      [2, h - 3],
      [w - 3, h - 3],
      [Math.floor(w / 2), 2],
      [Math.floor(w / 2), h - 3],
      [2, Math.floor(h / 2)],
      [w - 3, Math.floor(h / 2)],
    ];
    for (const [cx, cy] of autoCoords) {
      if (cx >= 0 && cy >= 0 && cx < w && cy < h) {
        const idx = (cy * w + cx) * 4;
        if (src[idx + 3] > 20) {
          samples.push([src[idx], src[idx + 1], src[idx + 2]]);
        }
      }
    }
  }

  if (samples.length === 0) {
    return out;
  }

  const tol = Math.max(6, options.tolerance);
  const featherSpan = Math.max(0, options.feather);
  const hardCutoff = tol;
  const softCutoff = tol + featherSpan;

  const minColorDist = (pos: number): number => {
    const i = pos * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    let minDist = Infinity;
    for (let s = 0; s < samples.length; s++) {
      const dr = r - samples[s][0];
      const dg = g - samples[s][1];
      const db = b - samples[s][2];
      // Perceptually weighted color distance normalized to ~Euclidean scale
      const d = Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11) * 1.732;
      if (d < minDist) minDist = d;
    }
    return minDist;
  };

  if (options.removeInteriorHoles) {
    // Global matching across entire image (removes enclosed gaps inside handles/straps/cords)
    for (let pos = 0; pos < w * h; pos++) {
      const dist = minColorDist(pos);
      const alphaIdx = pos * 4 + 3;
      if (dist <= hardCutoff) {
        data[alphaIdx] = 0;
      } else if (featherSpan > 0 && dist <= softCutoff) {
        const ratio = (dist - hardCutoff) / featherSpan;
        data[alphaIdx] = Math.min(data[alphaIdx], Math.round(ratio * 255));
      }
    }
    return out;
  }

  // Edge-connected flood-fill from image borders + user sample seeds
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const trySeed = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const pos = y * w + x;
    if (!visited[pos] && minColorDist(pos) <= softCutoff) {
      visited[pos] = 1;
      queue[tail++] = pos;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x, 0);
    trySeed(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    trySeed(0, y);
    trySeed(w - 1, y);
  }
  if (options.samplePoints) {
    for (const pt of options.samplePoints) {
      trySeed(Math.round(pt.x), Math.round(pt.y));
    }
  }

  while (head < tail) {
    const pos = queue[head++];
    const x = pos % w;
    const y = (pos - x) / w;
    const dist = minColorDist(pos);
    const alphaIndex = pos * 4 + 3;
    if (dist <= hardCutoff) {
      data[alphaIndex] = 0;
    } else if (featherSpan > 0 && dist <= softCutoff) {
      const ratio = (dist - hardCutoff) / featherSpan;
      data[alphaIndex] = Math.min(data[alphaIndex], Math.round(ratio * 255));
    }

    if (x > 0) trySeed(x - 1, y);
    if (x < w - 1) trySeed(x + 1, y);
    if (y > 0) trySeed(x, y - 1);
    if (y < h - 1) trySeed(x, y + 1);
  }

  return out;
}

/**
 * One-click client-side background removal convenience helper.
 */
export async function removeImageBackgroundClientSide(
  imageSrc: string,
  tolerance = 42
): Promise<string> {
  const { canvas, originalData } = await loadImageOntoCanvas(imageSrc, 760);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context олдсонгүй.');
  const processed = computeBackgroundRemovedImageData(originalData, {
    tolerance,
    feather: 14,
    removeInteriorHoles: false,
  });
  ctx.putImageData(processed, 0, 0);
  return encodeTransparentCanvasCompact(canvas);
}

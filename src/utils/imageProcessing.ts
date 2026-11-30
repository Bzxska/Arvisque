/**
 * Client-side image compression and one-click background removal using HTML5 Canvas.
 * Keeps data URLs compact (< 250KB) for safe Firestore storage.
 */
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
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * One-click client-side background removal:
 * Samples the 4 image corners to estimate the uniform backdrop color and applies
 * edge-connected flood-fill transparency with soft edge feathering.
 */
export async function removeImageBackgroundClientSide(
  imageSrc: string,
  tolerance = 42
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () =>
      reject(new Error('Зургийн дэвсгэр арилгахад ачаалж чадсангүй (CORS эсвэл буруу линк).'));
    img.onload = () => {
      const maxDim = 820;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context олдсонгүй.'));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;

      // Sample corners for background color reference
      const cornerCoords = [
        [2, 2],
        [w - 3, 2],
        [2, h - 3],
        [w - 3, h - 3],
      ];
      let bgR = 0;
      let bgG = 0;
      let bgB = 0;
      let validSamples = 0;
      for (const [cx, cy] of cornerCoords) {
        if (cx >= 0 && cy >= 0 && cx < w && cy < h) {
          const idx = (cy * w + cx) * 4;
          bgR += data[idx];
          bgG += data[idx + 1];
          bgB += data[idx + 2];
          validSamples++;
        }
      }
      if (validSamples > 0) {
        bgR /= validSamples;
        bgG /= validSamples;
        bgB /= validSamples;
      }

      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;

      const colorDist = (pxIndex: number) => {
        const i = pxIndex * 4;
        const dr = data[i] - bgR;
        const dg = data[i + 1] - bgG;
        const db = data[i + 2] - bgB;
        return Math.sqrt(dr * dr + dg * dg + db * db);
      };

      const enqueue = (x: number, y: number) => {
        const pos = y * w + x;
        if (!visited[pos] && colorDist(pos) <= tolerance) {
          visited[pos] = 1;
          queue[tail++] = pos;
        }
      };

      // Seed flood-fill from image borders
      for (let x = 0; x < w; x++) {
        enqueue(x, 0);
        enqueue(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        enqueue(0, y);
        enqueue(w - 1, y);
      }

      while (head < tail) {
        const pos = queue[head++];
        const x = pos % w;
        const y = (pos - x) / w;
        const dist = colorDist(pos);
        const alphaIndex = pos * 4 + 3;
        if (dist <= tolerance * 0.72) {
          data[alphaIndex] = 0;
        } else {
          // Soft feather near edge
          const ratio = (dist - tolerance * 0.72) / (tolerance * 0.28);
          data[alphaIndex] = Math.min(data[alphaIndex], Math.round(ratio * 255));
        }

        if (x > 0) enqueue(x - 1, y);
        if (x < w - 1) enqueue(x + 1, y);
        if (y > 0) enqueue(x, y - 1);
        if (y < h - 1) enqueue(x, y + 1);
      }

      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.src = imageSrc;
  });
}

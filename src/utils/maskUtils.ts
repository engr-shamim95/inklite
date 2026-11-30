export function createFullMask(width: number, height: number): Uint8ClampedArray {
  return new Uint8ClampedArray(width * height).fill(255);
}

export function cloneMask(mask: Uint8ClampedArray): Uint8ClampedArray {
  return new Uint8ClampedArray(mask);
}

/**
 * Paints a smooth brush stroke onto the alpha mask.
 * mode === 'restore' pushes alpha toward 255; 'erase' pushes alpha toward 0.
 */
export function paintBrushStroke(
  mask: Uint8ClampedArray,
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  radius: number,
  hardness = 0.7,
  mode: 'restore' | 'erase'
): void {
  const safeRadius = Math.max(1, radius);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  const step = Math.max(1, safeRadius * 0.25);
  const steps = Math.max(1, Math.ceil(dist / step));
  const innerRadius = safeRadius * Math.max(0, Math.min(0.99, hardness));
  const rCeil = Math.ceil(safeRadius);

  for (let s = 0; s <= steps; s++) {
    const t = steps === 0 ? 0 : s / steps;
    const cx = x0 + dx * t;
    const cy = y0 + dy * t;

    const minX = Math.max(0, Math.floor(cx - rCeil));
    const maxX = Math.min(width - 1, Math.ceil(cx + rCeil));
    const minY = Math.max(0, Math.floor(cy - rCeil));
    const maxY = Math.min(height - 1, Math.ceil(cy + rCeil));

    for (let y = minY; y <= maxY; y++) {
      const rowOffset = y * width;
      for (let x = minX; x <= maxX; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d > safeRadius) continue;

        let strength = 1;
        if (d > innerRadius) {
          strength = 1 - (d - innerRadius) / Math.max(0.001, safeRadius - innerRadius);
        }
        const idx = rowOffset + x;
        if (mode === 'restore') {
          const target = Math.round(strength * 255);
          if (target > mask[idx]) {
            mask[idx] = target;
          }
        } else {
          const target = Math.round((1 - strength) * 255);
          if (target < mask[idx]) {
            mask[idx] = target;
          }
        }
      }
    }
  }
}

/**
 * Flood-fills contiguous region from (startX, startY) based on RGB Euclidean color similarity.
 */
export function magicWandFloodFill(
  imageData: ImageData,
  mask: Uint8ClampedArray,
  width: number,
  height: number,
  startX: number,
  startY: number,
  tolerance: number,
  mode: 'erase' | 'restore'
): number {
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sx >= width || sy < 0 || sy >= height) return 0;

  const data = imageData.data;
  const seedOffset = (sy * width + sx) * 4;
  const sr = data[seedOffset];
  const sg = data[seedOffset + 1];
  const sb = data[seedOffset + 2];

  // Calibrated Euclidean distance scale so tolerance 10..40 maps cleanly to photo backdrops
  const clampedTol = Math.max(1, Math.min(100, tolerance));
  const maxDist = (clampedTol / 100) * 260;
  const maxDistSq = maxDist * maxDist;
  const softStartSq = (maxDist * 0.82) * (maxDist * 0.82);

  const totalPixels = width * height;
  const visited = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const startIdx = sy * width + sx;
  queue[tail++] = startIdx;
  visited[startIdx] = 1;

  let modifiedCount = 0;

  while (head < tail) {
    const idx = queue[head++];
    const pOffset = idx * 4;
    const dr = data[pOffset] - sr;
    const dg = data[pOffset + 1] - sg;
    const db = data[pOffset + 2] - sb;
    const distSq = dr * dr + dg * dg + db * db;

    if (distSq > maxDistSq) continue;

    let blend = 1;
    if (distSq > softStartSq && maxDistSq > softStartSq) {
      blend = 1 - (distSq - softStartSq) / (maxDistSq - softStartSq);
    }

    if (mode === 'erase') {
      const nextVal = Math.round((1 - blend) * 255);
      if (nextVal < mask[idx]) {
        mask[idx] = nextVal;
        modifiedCount++;
      }
    } else {
      const nextVal = Math.round(blend * 255);
      if (nextVal > mask[idx]) {
        mask[idx] = nextVal;
        modifiedCount++;
      }
    }

    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) {
      const left = idx - 1;
      if (!visited[left]) {
        visited[left] = 1;
        queue[tail++] = left;
      }
    }
    if (x < width - 1) {
      const right = idx + 1;
      if (!visited[right]) {
        visited[right] = 1;
        queue[tail++] = right;
      }
    }
    if (y > 0) {
      const up = idx - width;
      if (!visited[up]) {
        visited[up] = 1;
        queue[tail++] = up;
      }
    }
    if (y < height - 1) {
      const down = idx + width;
      if (!visited[down]) {
        visited[down] = 1;
        queue[tail++] = down;
      }
    }
  }

  return modifiedCount;
}

/**
 * Fallback automatic background remover when AI segmentation is offline/unavailable.
 * Checks if at least two image corners share a similar backdrop color and flood-fills
 * contiguous matching regions from those corners.
 */
export function autoRemoveCornerBackdrop(
  imageData: ImageData,
  mask: Uint8ClampedArray,
  width: number,
  height: number,
  tolerance = 15
): number {
  if (width < 12 || height < 12) return 0;

  const pad = Math.min(6, Math.floor(Math.min(width, height) * 0.05));
  const corners = [
    { x: pad, y: pad },
    { x: width - 1 - pad, y: pad },
    { x: pad, y: height - 1 - pad },
    { x: width - 1 - pad, y: height - 1 - pad },
  ];

  const getRgb = (x: number, y: number) => {
    const off = (y * width + x) * 4;
    return [imageData.data[off], imageData.data[off + 1], imageData.data[off + 2]] as const;
  };

  const cRgb = corners.map((c) => getRgb(c.x, c.y));
  const matchingCorners = new Set<number>();

  for (let i = 0; i < cRgb.length; i++) {
    for (let j = i + 1; j < cRgb.length; j++) {
      const dist = Math.hypot(
        cRgb[i][0] - cRgb[j][0],
        cRgb[i][1] - cRgb[j][1],
        cRgb[i][2] - cRgb[j][2]
      );
      if (dist <= 55) {
        matchingCorners.add(i);
        matchingCorners.add(j);
      }
    }
  }

  if (matchingCorners.size < 2) return 0;

  let totalChanged = 0;
  for (const idx of matchingCorners) {
    const c = corners[idx];
    totalChanged += magicWandFloodFill(
      imageData,
      mask,
      width,
      height,
      c.x,
      c.y,
      tolerance,
      'erase'
    );
  }
  return totalChanged;
}

/**
 * Applies a fast 2-pass separable box blur to feather mask edges smoothly.
 */
export function featherMask(
  mask: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number
): Uint8ClampedArray {
  const r = Math.round(Math.max(0, Math.min(16, radius)));
  if (r === 0) return mask;

  const tmp = new Uint8ClampedArray(width * height);
  const out = new Uint8ClampedArray(width * height);
  const windowSize = r * 2 + 1;

  // Horizontal pass
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let sum = 0;
    for (let k = -r; k <= r; k++) {
      const cx = Math.max(0, Math.min(width - 1, k));
      sum += mask[row + cx];
    }
    for (let x = 0; x < width; x++) {
      tmp[row + x] = Math.round(sum / windowSize);
      const removeX = Math.max(0, x - r);
      const addX = Math.min(width - 1, x + r + 1);
      sum += mask[row + addX] - mask[row + removeX];
    }
  }

  // Vertical pass
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let k = -r; k <= r; k++) {
      const cy = Math.max(0, Math.min(height - 1, k));
      sum += tmp[cy * width + x];
    }
    for (let y = 0; y < height; y++) {
      out[y * width + x] = Math.round(sum / windowSize);
      const removeY = Math.max(0, y - r);
      const addY = Math.min(height - 1, y + r + 1);
      sum += tmp[addY * width + x] - tmp[removeY * width + x];
    }
  }

  return out;
}

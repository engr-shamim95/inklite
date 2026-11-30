import { describe, expect, it } from 'vitest';
import {
  autoRemoveCornerBackdrop,
  createFullMask,
  featherMask,
  magicWandFloodFill,
  paintBrushStroke,
} from '../maskUtils';

function makeTwoToneImageData(): ImageData {
  // 10x10 image: left 5 cols dark (15,15,15), right 5 cols bright (240,220,200)
  const w = 10;
  const h = 10;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const isLeft = x < 5;
      data[idx] = isLeft ? 15 : 240;
      data[idx + 1] = isLeft ? 15 : 220;
      data[idx + 2] = isLeft ? 15 : 200;
      data[idx + 3] = 255;
    }
  }
  return { data, width: w, height: h, colorSpace: 'srgb' } as ImageData;
}

describe('maskUtils', () => {
  it('erases contiguous dark region via magicWandFloodFill without touching bright subject', () => {
    const img = makeTwoToneImageData();
    const mask = createFullMask(10, 10);

    const changed = magicWandFloodFill(img, mask, 10, 10, 1, 1, 15, 'erase');
    expect(changed).toBe(50);

    // Left side erased
    expect(mask[0]).toBe(0);
    expect(mask[4 + 9 * 10]).toBe(0);
    // Right side untouched
    expect(mask[5]).toBe(255);
    expect(mask[9 + 9 * 10]).toBe(255);
  });

  it('paints erase and restore strokes onto mask', () => {
    const mask = createFullMask(20, 20);
    paintBrushStroke(mask, 20, 20, 10, 10, 10, 10, 4, 0.8, 'erase');
    expect(mask[10 * 20 + 10]).toBe(0);
    expect(mask[0]).toBe(255);

    paintBrushStroke(mask, 20, 20, 10, 10, 10, 10, 4, 0.8, 'restore');
    expect(mask[10 * 20 + 10]).toBe(255);
  });

  it('feathers mask edges smoothly when radius > 0', () => {
    const mask = createFullMask(10, 10);
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 5; x++) {
        mask[y * 10 + x] = 0;
      }
    }
    const feathered = featherMask(mask, 10, 10, 1);
    expect(feathered[5 * 10 + 4]).toBeGreaterThan(0);
    expect(feathered[5 * 10 + 4]).toBeLessThan(255);
  });

  it('autoRemoveCornerBackdrop clears uniform outer backdrop while keeping center subject', () => {
    const w = 24;
    const h = 24;
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const isCenter = x >= 8 && x <= 15 && y >= 8 && y <= 15;
        data[idx] = isCenter ? 220 : 18;
        data[idx + 1] = isCenter ? 180 : 20;
        data[idx + 2] = isCenter ? 150 : 25;
        data[idx + 3] = 255;
      }
    }
    const img = { data, width: w, height: h, colorSpace: 'srgb' } as ImageData;
    const mask = createFullMask(w, h);
    const cleared = autoRemoveCornerBackdrop(img, mask, w, h, 15);
    expect(cleared).toBe(24 * 24 - 8 * 8);
    expect(mask[0]).toBe(0);
    expect(mask[12 * w + 12]).toBe(255);
  });
});

import { describe, expect, it } from 'vitest';
import {
  buildSubjectLut,
  computeInkMetrics,
  hexToRgb,
  lightnessToGrayHex,
  rgbToCmyk,
} from '../inkMath';

function makeSolidImageData(w: number, h: number, r: number, g: number, b: number): ImageData {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  return { data, width: w, height: h, colorSpace: 'srgb' } as ImageData;
}

describe('inkMath', () => {
  it('converts pure white, light gray, and pure black accurately to CMYK K%', () => {
    expect(rgbToCmyk(255, 255, 255).k).toBeCloseTo(0, 2);
    expect(rgbToCmyk(0, 0, 0).k).toBeCloseTo(100, 2);

    // #EBEBEB (235, 235, 235) -> K = (1 - 235/255)*100 ≈ 7.84%
    const softGray = rgbToCmyk(235, 235, 235);
    expect(softGray.k).toBeCloseTo(7.84, 1);
    expect(softGray.c).toBeCloseTo(0, 2);
    expect(softGray.m).toBeCloseTo(0, 2);
    expect(softGray.y).toBeCloseTo(0, 2);
  });

  it('parses hex and generates neutral light gray hexes', () => {
    expect(hexToRgb('#EBEBEB')).toEqual({ r: 235, g: 235, b: 235 });
    expect(hexToRgb('#fff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(lightnessToGrayHex(100)).toBe('#FFFFFF');
    expect(lightnessToGrayHex(0)).toBe('#000000');
  });

  it('builds subject LUT respecting blackLift floor', () => {
    const identity = buildSubjectLut(0, 1);
    expect(identity[0]).toBe(0);
    expect(identity[255]).toBe(255);

    const lifted = buildSubjectLut(20, 1);
    expect(lifted[0]).toBe(51); // 20% of 255
    expect(lifted[255]).toBe(255);
    expect(lifted[128]).toBeGreaterThan(128);
  });

  it('computes high black ink savings when replacing dark backdrop with light gray', () => {
    const orig = makeSolidImageData(10, 10, 20, 20, 20); // ~92% K
    const mod = makeSolidImageData(10, 10, 235, 235, 235); // ~7.8% K
    const metrics = computeInkMetrics(orig, mod, '#EBEBEB');

    expect(metrics.originalK).toBeGreaterThan(90);
    expect(metrics.modifiedK).toBeLessThan(9);
    expect(metrics.blackSavedPercent).toBeGreaterThan(90);
    expect(metrics.bgKPercent).toBeCloseTo(7.84, 1);
  });
});

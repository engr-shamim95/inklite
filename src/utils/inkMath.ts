import type { BackgroundPreset, InkMetrics } from '../types/editor';

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'soft-gray',
    labelBn: 'সফট স্টুডিও হাল্কা ধূসর',
    labelEn: 'Soft Studio Light Gray',
    hex: '#EBEBEB',
    recommended: true,
  },
  {
    id: 'ultra-light',
    labelBn: 'অতি হাল্কা ধূসর',
    labelEn: 'Ultra-Light Mist',
    hex: '#F5F5F5',
  },
  {
    id: 'pure-white',
    labelBn: 'সাদা (০% কালি)',
    labelEn: 'Pure White (0% Ink)',
    hex: '#FFFFFF',
  },
  {
    id: 'classic-gray',
    labelBn: 'ক্লাসিক হাল্কা ধূসর',
    labelEn: 'Classic Light Gray',
    hex: '#DCDCDC',
  },
  {
    id: 'warm-light',
    labelBn: 'হাল্কা উষ্ণ ধূসর',
    labelEn: 'Warm Light Ivory',
    hex: '#F3EFE6',
  },
  {
    id: 'cool-ice',
    labelBn: 'হাল্কা নীলচে ধূসর',
    labelEn: 'Cool Ice Gray',
    hex: '#ECF1F6',
  },
];

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface CMYK {
  c: number;
  m: number;
  y: number;
  k: number;
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return {
      r: Number.isNaN(r) ? 235 : r,
      g: Number.isNaN(g) ? 235 : g,
      b: Number.isNaN(b) ? 235 : b,
    };
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return {
      r: Number.isNaN(r) ? 235 : r,
      g: Number.isNaN(g) ? 235 : g,
      b: Number.isNaN(b) ? 235 : b,
    };
  }
  return { r: 235, g: 235, b: 235 };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function lightnessToGrayHex(lightnessPercent: number): string {
  const clamped = Math.max(0, Math.min(100, lightnessPercent));
  const value = Math.round((clamped / 100) * 255);
  return rgbToHex(value, value, value);
}

export function rgbToCmyk(r: number, g: number, b: number): CMYK {
  const rn = Math.max(0, Math.min(255, r)) / 255;
  const gn = Math.max(0, Math.min(255, g)) / 255;
  const bn = Math.max(0, Math.min(255, b)) / 255;

  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 0.999999) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }

  const denom = 1 - k;
  const c = ((1 - rn - k) / denom) * 100;
  const m = ((1 - gn - k) / denom) * 100;
  const y = ((1 - bn - k) / denom) * 100;

  return {
    c,
    m,
    y,
    k: k * 100,
  };
}

export function relativeLuminance(r: number, g: number, b: number): number {
  return ((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255) * 100;
}

/**
 * Builds a 256-entry lookup table for foreground pixels.
 * blackLift (0..45%) raises pure black so heavy dark areas print as soft charcoal,
 * saving significant black ink while gamma preserves midtone legibility.
 */
export function buildSubjectLut(blackLift: number, gamma: number): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256);
  const clampedLift = Math.max(0, Math.min(60, blackLift));
  const floor = Math.round((clampedLift / 100) * 255);
  const safeGamma = Math.max(0.2, Math.min(2.5, gamma));

  for (let i = 0; i < 256; i++) {
    const normalized = i / 255;
    const adjusted = Math.pow(normalized, 1 / safeGamma);
    lut[i] = Math.round(floor + adjusted * (255 - floor));
  }
  return lut;
}

export function computeInkMetrics(
  origData: ImageData,
  modData: ImageData,
  bgHex: string
): InkMetrics {
  const len = Math.min(origData.data.length, modData.data.length);
  const pixelCount = Math.max(1, Math.floor(len / 4));

  let origKSum = 0;
  let origTacSum = 0;
  let modKSum = 0;
  let modTacSum = 0;

  for (let i = 0; i < len; i += 4) {
    const oCmyk = rgbToCmyk(
      origData.data[i],
      origData.data[i + 1],
      origData.data[i + 2]
    );
    origKSum += oCmyk.k;
    origTacSum += oCmyk.c + oCmyk.m + oCmyk.y + oCmyk.k;

    const mCmyk = rgbToCmyk(
      modData.data[i],
      modData.data[i + 1],
      modData.data[i + 2]
    );
    modKSum += mCmyk.k;
    modTacSum += mCmyk.c + mCmyk.m + mCmyk.y + mCmyk.k;
  }

  const originalK = origKSum / pixelCount;
  const modifiedK = modKSum / pixelCount;
  const originalTAC = origTacSum / pixelCount;
  const modifiedTAC = modTacSum / pixelCount;

  const blackSavedPercent =
    originalK <= 0.05 ? 0 : ((originalK - modifiedK) / originalK) * 100;

  const bgRgb = hexToRgb(bgHex);
  const bgCmyk = rgbToCmyk(bgRgb.r, bgRgb.g, bgRgb.b);
  const bgLuminance = relativeLuminance(bgRgb.r, bgRgb.g, bgRgb.b);

  return {
    originalK,
    modifiedK,
    originalTAC,
    modifiedTAC,
    blackSavedPercent,
    bgKPercent: bgCmyk.k,
    bgLuminance,
  };
}

import type { InkSaverOptions } from '../types/editor';
import { buildSubjectLut, hexToRgb } from './inkMath';
import { featherMask } from './maskUtils';

export function compositeImage(
  origData: ImageData,
  mask: Uint8ClampedArray,
  options: InkSaverOptions,
  targetCanvas: HTMLCanvasElement
): ImageData {
  const { width, height } = origData;
  if (targetCanvas.width !== width) targetCanvas.width = width;
  if (targetCanvas.height !== height) targetCanvas.height = height;

  const ctx = targetCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire 2D canvas context for compositing');
  }

  const outData = ctx.createImageData(width, height);
  const out = outData.data;
  const src = origData.data;

  const lut = buildSubjectLut(options.blackLift, options.gamma);
  const effectiveMask =
    options.featherRadius > 0
      ? featherMask(mask, width, height, options.featherRadius)
      : mask;

  const bg = hexToRgb(options.backgroundColor);
  const pixelCount = width * height;

  for (let i = 0; i < pixelCount; i++) {
    const p = i * 4;
    let r = lut[src[p]];
    let g = lut[src[p + 1]];
    let b = lut[src[p + 2]];

    if (options.ecoGrayscale) {
      const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
      r = gray;
      g = gray;
      b = gray;
    }

    const alpha = effectiveMask[i] / 255;
    const invAlpha = 1 - alpha;

    out[p] = Math.round(r * alpha + bg.r * invAlpha);
    out[p + 1] = Math.round(g * alpha + bg.g * invAlpha);
    out[p + 2] = Math.round(b * alpha + bg.b * invAlpha);
    out[p + 3] = 255;
  }

  ctx.putImageData(outData, 0, 0);

  const { idStamp } = options;
  const trimmedId = idStamp.value.trim();
  if (idStamp.enabled && trimmedId.length > 0) {
    drawBottomIdStamp(ctx, width, height, trimmedId, idStamp);
  }

  return ctx.getImageData(0, 0, width, height);
}

function drawBottomIdStamp(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string,
  idStamp: InkSaverOptions['idStamp']
): void {
  const minDim = Math.min(width, height);
  const fontSize = Math.max(12, Math.round(minDim * (idStamp.fontSizePercent / 100)));
  const bottomPad = Math.max(8, Math.round(height * 0.025));

  ctx.save();
  ctx.font = `700 ${fontSize}px 'Inter', 'Hind Siliguri', ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';

  const centerX = width / 2;
  const baselineY = height - bottomPad;

  if (idStamp.showBackdropStrip) {
    const metrics = ctx.measureText(text);
    const padX = Math.round(fontSize * 0.65);
    const padY = Math.round(fontSize * 0.28);
    const boxW = metrics.width + padX * 2;
    const boxH = fontSize + padY * 2;
    const boxX = centerX - boxW / 2;
    const boxY = baselineY - fontSize - padY * 0.7;
    const radius = Math.min(12, Math.round(fontSize * 0.35));

    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(boxX, boxY, boxW, boxH, radius);
    } else {
      ctx.rect(boxX, boxY, boxW, boxH);
    }
    ctx.fill();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = Math.max(1, fontSize * 0.05);
    ctx.stroke();
  }

  ctx.fillStyle = idStamp.textColor;
  ctx.fillText(text, centerX, baselineY);
  ctx.restore();
}

export function sampleCanvasImageData(
  canvas: HTMLCanvasElement,
  maxDimension = 220
): ImageData {
  const scale = Math.min(1, maxDimension / Math.max(canvas.width, canvas.height));
  const w = Math.max(1, Math.round(canvas.width * scale));
  const h = Math.max(1, Math.round(canvas.height * scale));

  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const ctx = tmp.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to create downsampled metrics canvas');
  }
  ctx.drawImage(canvas, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

import { removeBackground } from '@imgly/background-removal';

export interface AiProgressEvent {
  stage: string;
  progress: number; // 0..100
}

/**
 * Runs @imgly/background-removal locally in the browser and returns
 * a single-channel alpha mask matching (width * height).
 */
export async function runAiBackgroundRemoval(
  sourceCanvas: HTMLCanvasElement,
  onProgress?: (event: AiProgressEvent) => void
): Promise<Uint8ClampedArray> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    sourceCanvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Failed to encode canvas image for AI segmentation'));
    }, 'image/png');
  });

  const resultBlob = await removeBackground(blob, {
    output: {
      format: 'image/png',
    },
    progress: (key: string, current: number, total: number) => {
      if (!onProgress) return;
      const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
      onProgress({ stage: key, progress: pct });
    },
  });

  const bitmap = await createImageBitmap(resultBlob);
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = sourceCanvas.width;
  tempCanvas.height = sourceCanvas.height;
  const ctx = tempCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for AI mask extraction');
  }

  ctx.drawImage(bitmap, 0, 0, sourceCanvas.width, sourceCanvas.height);
  bitmap.close();

  const rgba = ctx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height).data;
  const mask = new Uint8ClampedArray(sourceCanvas.width * sourceCanvas.height);
  for (let i = 0; i < mask.length; i++) {
    mask[i] = rgba[i * 4 + 3];
  }

  return mask;
}

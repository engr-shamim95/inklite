export interface SampleImageDef {
  id: string;
  labelBn: string;
  labelEn: string;
  generate: () => HTMLCanvasElement;
}

function createDarkPortraitSample(): HTMLCanvasElement {
  const width = 640;
  const height = 780;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Dark studio background (high black ink load)
  const bgGrad = ctx.createRadialGradient(width * 0.5, height * 0.36, 40, width * 0.5, height * 0.45, 520);
  bgGrad.addColorStop(0, '#1E2128');
  bgGrad.addColorStop(0.55, '#15171D');
  bgGrad.addColorStop(1, '#0F1015');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle backdrop texture rings
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(width * 0.5, height * 0.38, 220, 0, Math.PI * 2);
  ctx.stroke();

  // Shoulders / navy suit jacket
  ctx.fillStyle = '#2B3D5B';
  ctx.beginPath();
  ctx.moveTo(110, 780);
  ctx.quadraticCurveTo(130, 540, 250, 505);
  ctx.lineTo(390, 505);
  ctx.quadraticCurveTo(510, 540, 530, 780);
  ctx.closePath();
  ctx.fill();

  // Shirt & collar
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.moveTo(265, 505);
  ctx.lineTo(320, 665);
  ctx.lineTo(375, 505);
  ctx.closePath();
  ctx.fill();

  // Tie
  ctx.fillStyle = '#0F766E';
  ctx.beginPath();
  ctx.moveTo(308, 535);
  ctx.lineTo(332, 535);
  ctx.lineTo(342, 650);
  ctx.lineTo(320, 685);
  ctx.lineTo(298, 650);
  ctx.closePath();
  ctx.fill();

  // Neck
  ctx.fillStyle = '#D99B72';
  ctx.fillRect(284, 425, 72, 95);

  // Ears
  ctx.fillStyle = '#D08F66';
  ctx.beginPath();
  ctx.ellipse(222, 315, 16, 28, 0, 0, Math.PI * 2);
  ctx.ellipse(418, 315, 16, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head
  const faceGrad = ctx.createRadialGradient(305, 290, 20, 320, 315, 130);
  faceGrad.addColorStop(0, '#F0B892');
  faceGrad.addColorStop(1, '#D39268');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(320, 310, 96, 124, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = '#3B2A22';
  ctx.beginPath();
  ctx.ellipse(320, 222, 100, 64, 0, Math.PI, Math.PI * 2);
  ctx.quadraticCurveTo(426, 238, 414, 290);
  ctx.quadraticCurveTo(385, 226, 320, 232);
  ctx.quadraticCurveTo(255, 226, 226, 290);
  ctx.quadraticCurveTo(214, 238, 220, 222);
  ctx.fill();

  // Eyebrows & Eyes
  ctx.fillStyle = '#1E1B18';
  ctx.fillRect(262, 278, 36, 7);
  ctx.fillRect(342, 278, 36, 7);

  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(280, 304, 8, 0, Math.PI * 2);
  ctx.arc(360, 304, 8, 0, Math.PI * 2);
  ctx.fill();

  // Nose & gentle smile
  ctx.strokeStyle = '#B5734D';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(320, 305);
  ctx.lineTo(314, 344);
  ctx.lineTo(328, 347);
  ctx.stroke();

  ctx.strokeStyle = '#9A4E3B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(320, 365, 26, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  return canvas;
}

function createDarkProductSample(): HTMLCanvasElement {
  const width = 760;
  const height = 560;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Heavy dark slate background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#141619');
  bg.addColorStop(1, '#23272F');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Product card / camera body illustration in the center
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.roundRect(190, 155, 380, 250, 28);
  ctx.fill();

  // Top viewfinder bump
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.roundRect(275, 118, 175, 48, 14);
  ctx.fill();

  // Grip
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(190, 155, 76, 250, [28, 0, 0, 28]);
  ctx.fill();

  // Lens ring
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(405, 280, 92, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0EA5E9';
  ctx.beginPath();
  ctx.arc(405, 280, 64, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(405, 280, 36, 0, Math.PI * 2);
  ctx.fill();

  // Lens reflection
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(386, 258, 14, 8, -0.5, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

export const SAMPLE_IMAGES: SampleImageDef[] = [
  {
    id: 'portrait',
    labelBn: 'স্যাম্পল পোর্ট্রেট (কালো ব্যাকগ্রাউন্ড)',
    labelEn: 'Sample Portrait (Dark Backdrop)',
    generate: createDarkPortraitSample,
  },
  {
    id: 'product',
    labelBn: 'স্যাম্পল প্রোডাক্ট (ডার্ক ব্যাকগ্রাউন্ড)',
    labelEn: 'Sample Product (Dark Backdrop)',
    generate: createDarkProductSample,
  },
];

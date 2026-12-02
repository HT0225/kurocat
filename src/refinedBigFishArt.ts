import body from './assets/dafeiyu/refined/runtime/body.webp';
import blink from './assets/dafeiyu/refined/runtime/blink.webp';
import happy from './assets/dafeiyu/refined/runtime/happy.webp';
import shy from './assets/dafeiyu/refined/runtime/shy.webp';
import drowsy from './assets/dafeiyu/refined/runtime/drowsy.webp';
import asleep from './assets/dafeiyu/refined/runtime/asleep.webp';
import awake from './assets/dafeiyu/refined/runtime/awake.webp';
import closing from './assets/dafeiyu/refined/runtime/closing.webp';
import opening from './assets/dafeiyu/refined/runtime/opening.webp';
import limbs from './assets/dafeiyu/refined/runtime/limbs.webp';
import { drawExpressionPatch, type AtlasPiece } from './spriteLayers';

export const refinedBigFishArt = {
  urls: { idle: body, blink, happy, shy, drowsy, closing, asleep, opening, awake, limbs },
  width: 1199,
  height: 1312,
  shoulders: [[0.388, 0.551], [0.597, 0.551]] as const,
  eyes: [[0.401, 0.423], [0.575, 0.423]] as const,
  tailRoot: [0.630, 0.713] as const,
};

export const refinedSleeves = {
  left: { rectangle: [117, 60, 165, 246], anchor: { x: 233, y: 91 }, tip: { x: 163, y: 276 } },
  right: { rectangle: [438, 60, 164, 246], anchor: { x: 488, y: 91 }, tip: { x: 550, y: 276 } },
} satisfies Record<string, AtlasPiece>;

function createRefinedWhaleFinPaths() {
  const rim = new Path2D();
  rim.moveTo(-19, -7);
  rim.bezierCurveTo(-12, -8, -8, -11, -7, -18);
  rim.bezierCurveTo(-6, -26, 1, -33, 10, -37);
  rim.bezierCurveTo(12, -38, 13, -35, 13, -32);
  rim.bezierCurveTo(15, -23, 21, -15, 12, -6);
  rim.bezierCurveTo(22, -10, 26, -1, 38, 0);
  rim.bezierCurveTo(35, 9, 28, 15, 19, 17);
  rim.bezierCurveTo(10, 20, 0, 15, -5, 11);
  rim.bezierCurveTo(-9, 8, -14, 7, -19, 7);
  rim.closePath();

  const ribs = new Path2D();
  ribs.moveTo(-10, 0);
  ribs.bezierCurveTo(-4, -7, -5, -25, 8, -34);
  ribs.moveTo(-6, 1);
  ribs.quadraticCurveTo(1, -10, 11, -31);
  ribs.moveTo(-2, 3);
  ribs.quadraticCurveTo(10, -4, 14, -24);
  ribs.moveTo(-5, 5);
  ribs.bezierCurveTo(8, 3, 20, -4, 32, 1);
  ribs.moveTo(-2, 8);
  ribs.quadraticCurveTo(21, 8, 33, 3);
  ribs.moveTo(3, 11);
  ribs.quadraticCurveTo(21, 16, 30, 9);
  return { rim, ribs };
}

let refinedWhaleFinPaths: ReturnType<typeof createRefinedWhaleFinPaths> | undefined;

export function drawRefinedWhaleFin(ctx: CanvasRenderingContext2D): void {
  const { rim, ribs } = refinedWhaleFinPaths ??= createRefinedWhaleFinPaths();
  ctx.save();
  const color = ctx.createRadialGradient(13, -8, 3, 11, -7, 40);
  color.addColorStop(0, '#7aafdb');
  color.addColorStop(0.46, '#5786bc');
  color.addColorStop(0.79, '#3a518a');
  color.addColorStop(1, '#273458');
  ctx.fillStyle = color;
  ctx.fill(rim);
  ctx.strokeStyle = '#192442';
  ctx.lineWidth = 2.1;
  ctx.lineJoin = 'round';
  ctx.stroke(rim);

  ctx.clip(rim);
  ctx.strokeStyle = 'rgba(26, 49, 94, 0.57)';
  ctx.lineWidth = 1.05;
  ctx.lineCap = 'round';
  ctx.stroke(ribs);
  ctx.restore();
}

export function drawRefinedBigFishFace(
  ctx: CanvasRenderingContext2D,
  bodyImage: HTMLImageElement,
  expression: HTMLImageElement | undefined,
  gazeX: number,
  gazeY: number,
): void {
  if (drawExpressionPatch(ctx, expression, [364, 380, 430, 280])) return;
  const opacity = Math.min(1, Math.hypot(gazeX, gazeY) / 1.5);
  if (opacity < 0.02) return;
  const dx = gazeX * 4;
  const dy = gazeY * 3;
  const sclera = ctx.createLinearGradient(0, 500, 0, 605);
  sclera.addColorStop(0, '#bfabd1');
  sclera.addColorStop(0.35, '#eadfea');
  sclera.addColorStop(1, '#fff9f9');
  for (const eye of [
    { iris: 485, left: 427, right: 530, upper: 505 },
    { iris: 686, left: 639, right: 747, upper: 504 },
  ]) {
    const { iris, left, right, upper } = eye;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.beginPath();
    ctx.moveTo(left, upper + 40);
    ctx.bezierCurveTo(left + 5, upper - 3, right - 7, upper - 3, right, upper + 35);
    ctx.bezierCurveTo(right + 4, upper + 106, left + 11, upper + 111, left, upper + 40);
    ctx.clip();
    ctx.fillStyle = sclera;
    ctx.fillRect(left - 5, upper - 8, right - left + 10, 114);
    ctx.beginPath();
    ctx.ellipse(iris + dx, 550 + dy, 42, 46, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(bodyImage, dx, dy, refinedBigFishArt.width, refinedBigFishArt.height);
    ctx.restore();
  }
}

export function drawRefinedBubble(
  ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, opacity: number,
): void {
  ctx.save();
  ctx.globalAlpha *= opacity;
  const sheen = ctx.createRadialGradient(x - radius * 0.38, y - radius * 0.45, 0, x, y, radius);
  sheen.addColorStop(0, 'rgba(239, 251, 255, 0.8)');
  sheen.addColorStop(0.46, 'rgba(182, 228, 250, 0.20)');
  sheen.addColorStop(0.82, 'rgba(125, 197, 234, 0.24)');
  sheen.addColorStop(1, 'rgba(91, 153, 216, 0.54)');
  ctx.fillStyle = sheen;
  ctx.strokeStyle = 'rgba(104, 181, 225, 0.76)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.70, Math.PI * 1.12, Math.PI * 1.58);
  ctx.stroke();
  ctx.restore();
}

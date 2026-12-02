import body from './assets/white-dragon/ornate/runtime/v2/body.webp';
import blink from './assets/white-dragon/ornate/runtime/v2/blink.webp';
import shy from './assets/white-dragon/ornate/runtime/v2/shy.webp';
import tired from './assets/white-dragon/ornate/runtime/v2/tired.webp';
import drowsy from './assets/white-dragon/ornate/runtime/v2/drowsy.webp';
import asleep from './assets/white-dragon/ornate/runtime/v2/asleep.webp';
import awake from './assets/white-dragon/ornate/runtime/v2/awake.webp';
import closing from './assets/white-dragon/ornate/runtime/v2/closing.webp';
import opening from './assets/white-dragon/ornate/runtime/v2/opening.webp';
import curious from './assets/white-dragon/ornate/runtime/v2/curious.webp';
import focused from './assets/white-dragon/ornate/runtime/v2/focused.webp';
import limbs from './assets/white-dragon/ornate/runtime/limbs.webp';

import { drawDressedArm, drawExpressionPatch, type AtlasPiece, type Point } from './spriteLayers';

export type IllustratedExpression = 'idle' | 'blink' | 'happy' | 'shy' | 'tired' | 'drowsy'
  | 'closing' | 'asleep' | 'opening' | 'awake' | 'curious' | 'focused';

const faceRectangle = [258, 524, 488, 306] as const;

export const ornateDragonArt = {
  urls: { idle: body, blink, shy, tired, drowsy, closing, asleep, opening, awake, curious, focused, limbs },
  width: 1007,
  height: 1562,
  shoulders: [[0.407, 0.552], [0.6, 0.552]] as const,
  eyes: [[0.39, 0.425], [0.61, 0.425]] as const,
  tailRoot: [0.70, 0.658] as const,
};

// The runtime atlas is encoded at half the source resolution.
const armPieces = {
  left: { rectangle: [105, 72, 144, 231], anchor: { x: 213, y: 102 }, tip: { x: 161, y: 278 } },
  right: { rectangle: [442, 72, 143, 231], anchor: { x: 476, y: 102 }, tip: { x: 527, y: 278 } },
} satisfies Record<string, AtlasPiece>;
export function drawOrnateDragonArm(
  ctx: CanvasRenderingContext2D,
  atlas: HTMLImageElement,
  origin: Point,
  target: Point,
  side: 'left' | 'right',
  maximumReach: number,
  squash: number,
): void {
  drawDressedArm(ctx, atlas, armPieces[side], origin, target, maximumReach, squash);
}

// Centerline and usable width on either side in the half-size tail artwork.
const tailAtlasSpans = [
  [968, 155, 39, 48], [945, 199, 40, 52], [908, 228, 37, 46],
  [866, 247, 33, 45], [823, 247, 33, 38], [781, 229, 33, 28],
  [754, 201, 30, 21], [745, 170, 25, 15], [750, 140, 18, 8], [764, 115, 8, 3],
] as const;
const tailTextures = new WeakMap<HTMLImageElement, HTMLCanvasElement>();

function getTailTexture(atlas: HTMLImageElement): HTMLCanvasElement | null {
  const cached = tailTextures.get(atlas);
  if (cached) return cached;
  const texture = document.createElement('canvas');
  texture.width = 180;
  texture.height = 44;
  const brush = texture.getContext('2d');
  if (!brush) return null;

  const source = document.createElement('canvas');
  source.width = 312;
  source.height = 200;
  const atlasBrush = source.getContext('2d', { willReadFrequently: true });
  if (!atlasBrush) return null;
  atlasBrush.drawImage(atlas, 708, 96, 312, 200, 0, 0, 312, 200);
  const pixels = atlasBrush.getImageData(0, 0, source.width, source.height).data;
  const strip = brush.createImageData(texture.width, texture.height);
  for (let col = 0; col < strip.width; col++) {
    const position = (col / (strip.width - 1)) * (tailAtlasSpans.length - 1);
    const index = Math.min(tailAtlasSpans.length - 2, Math.floor(position));
    const weight = position - index;
    const [x0, y0, outer0, inner0] = tailAtlasSpans[index];
    const [x1, y1, outer1, inner1] = tailAtlasSpans[index + 1];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const length = Math.hypot(dx, dy);
    const x = x0 + weight * dx - 708;
    const y = y0 + weight * dy - 96;
    const inner = inner0 + weight * (inner1 - inner0);
    const outer = outer0 + weight * (outer1 - outer0);
    for (let row = 0; row < strip.height; row++) {
      // The supplied tail curls left, so reverse the transverse direction for the right hip.
      const offset = 1 - 2 * row / (strip.height - 1);
      const distance = offset * (offset > 0 ? inner : outer);
      const sourceX = Math.round(x - distance * dy / length);
      const sourceY = Math.round(y + distance * dx / length);
      const pixel = (sourceY * source.width + sourceX) * 4;
      const destination = (row * strip.width + col) * 4;
      strip.data.set(pixels.subarray(pixel, pixel + 4), destination);
    }
  }
  brush.putImageData(strip, 0, 0);
  brush.globalCompositeOperation = 'destination-over';
  brush.fillStyle = '#ccb5e5';
  brush.fillRect(0, 0, texture.width, texture.height);
  brush.globalCompositeOperation = 'source-over';
  // Shade across the cylinder in texture space so the light bends with the scales.
  const shading = brush.createLinearGradient(0, 0, 0, texture.height);
  shading.addColorStop(0, 'rgba(102, 68, 142, 0.38)');
  shading.addColorStop(0.27, 'rgba(255, 248, 255, 0.34)');
  shading.addColorStop(0.43, 'rgba(255, 248, 255, 0.12)');
  shading.addColorStop(0.68, 'rgba(106, 73, 151, 0.10)');
  shading.addColorStop(1, 'rgba(67, 39, 105, 0.66)');
  brush.fillStyle = shading;
  brush.fillRect(0, 0, texture.width, texture.height);
  tailTextures.set(atlas, texture);
  return texture;
}

function tailSilhouette(samples: readonly { x: number; y: number; sideX: number; sideY: number }[], start = 0): Path2D {
  const shape = new Path2D();
  const first = samples[start];
  shape.moveTo(first.x + first.sideX, first.y + first.sideY);
  for (let index = start + 1; index < samples.length; index++) {
    const p = samples[index];
    shape.lineTo(p.x + p.sideX, p.y + p.sideY);
  }
  for (let index = samples.length - 2; index >= start; index--) {
    const p = samples[index];
    shape.lineTo(p.x - p.sideX, p.y - p.sideY);
  }
  shape.closePath();
  return shape;
}

export function drawOrnateDragonTail(
  ctx: CanvasRenderingContext2D,
  atlas: HTMLImageElement | undefined,
  origin: Point,
  target: Point,
  phase: number,
  pressure: number,
  returnCurl: number,
  keyboardTop: number,
  logicalWidth: number,
  layer: 'back' | 'front',
): void {
  // Both curves share a tangent where the tail leaves the upper arc.
  const crest = {
    x: Math.min(logicalWidth - 36, origin.x + 71 + phase * Math.max(0, target.x - origin.x - 112)),
    y: origin.y - 9 + phase * (Math.min(keyboardTop - 22, origin.y - 24, target.y - 32) - origin.y + 9),
  };
  const rootHandle = { x: origin.x + 29, y: origin.y + 10 };
  const slope = phase * 0.27;
  const beforeCrest = { x: crest.x - 21, y: crest.y - 21 * slope };
  const afterCrestX = Math.min(logicalWidth - 10, crest.x + 28 + returnCurl * 8);
  const afterCrest = { x: afterCrestX, y: crest.y + (afterCrestX - crest.x) * slope };
  const approach = Math.max(-1, Math.min(1, (target.x - crest.x - 14) / 28));
  const tipHandleLength = Math.min(44, 12 + Math.abs(target.x - crest.x) * 0.65);
  const tipHandle = {
    x: Math.min(logicalWidth - 5, target.x + (1 - phase) * 34 - phase * approach * tipHandleLength + returnCurl * 10),
    y: target.y + 46 - phase * 76 + pressure * 18 + returnCurl * 12,
  };
  const segments = 32;
  const samples = Array.from({ length: segments + 1 }, (_, index) => {
    const along = index / segments;
    const firstHalf = along < 0.5;
    const start = firstHalf ? origin : crest;
    const first = firstHalf ? rootHandle : afterCrest;
    const second = firstHalf ? beforeCrest : tipHandle;
    const end = firstHalf ? crest : target;
    const t = firstHalf ? along * 2 : along * 2 - 1;
    const remaining = 1 - t;
    const x = remaining ** 3 * start.x + 3 * remaining ** 2 * t * first.x
      + 3 * remaining * t ** 2 * second.x + t ** 3 * end.x;
    const y = remaining ** 3 * start.y + 3 * remaining ** 2 * t * first.y
      + 3 * remaining * t ** 2 * second.y + t ** 3 * end.y;
    const dx = remaining ** 2 * (first.x - start.x) + 2 * remaining * t * (second.x - first.x)
      + t ** 2 * (end.x - second.x);
    const dy = remaining ** 2 * (first.y - start.y) + 2 * remaining * t * (second.y - first.y)
      + t ** 2 * (end.y - second.y);
    const tangentLength = Math.max(0.01, Math.hypot(dx, dy));
    const bendX = remaining * (second.x - 2 * first.x + start.x) + t * (end.x - 2 * second.x + first.x);
    const bendY = remaining * (second.y - 2 * first.y + start.y) + t * (end.y - 2 * second.y + first.y);
    const contactBelly = Math.max(0, 1 - Math.abs(along - 0.82) / 0.23);
    const desiredRadius = (22 - 4 * phase * along) * (1 - along ** 1.55) ** 0.65
      * (1 + 0.17 * pressure * contactBelly);
    const bendLimit = 1.25 * tangentLength ** 3 / Math.max(0.01, Math.abs(dx * bendY - dy * bendX));
    const radius = Math.min(desiredRadius, bendLimit);
    return { x, y, sideX: (-dy / tangentLength) * radius, sideY: (dx / tangentLength) * radius };
  });

  const outline = tailSilhouette(samples);
  const frontStart = segments / 2;
  ctx.save();
  if (layer === 'front') {
    // Reveal the descending section as it meets the deck. Stroke the uncut outline
    // so the layer transition has no transverse line across the scales.
    const reveal = Math.max(0, Math.min(1, (phase - 0.14) / 0.28));
    const frontTop = keyboardTop - 16 + (1 - reveal) * 56;
    ctx.beginPath();
    ctx.rect(0, frontTop, logicalWidth, 200);
    ctx.clip();
    if (pressure > 0) {
      ctx.save();
      ctx.translate(target.x + 3, target.y + 1);
      ctx.scale(13 + pressure * 3, 4.5 + pressure);
      const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      shadow.addColorStop(0, `rgba(50, 28, 76, ${pressure * 0.38})`);
      shadow.addColorStop(1, 'rgba(50, 28, 76, 0)');
      ctx.fillStyle = shadow;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    ctx.clip(tailSilhouette(samples, frontStart));
  }
  const gradient = ctx.createLinearGradient(origin.x, origin.y, target.x, target.y);
  gradient.addColorStop(0, '#aa97c8');
  gradient.addColorStop(0.55, '#d2bfee');
  gradient.addColorStop(1, '#ede2f9');
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.65;
  ctx.strokeStyle = '#655278';
  ctx.fillStyle = gradient;
  ctx.fill(outline);
  ctx.save();
  ctx.clip(outline);

  const texture = atlas?.complete && atlas.naturalWidth > 0 ? getTailTexture(atlas) : null;
  if (texture) {
    // Adjacent strips follow the pose. The outline clips their overlap at sharp bends.
    for (let index = layer === 'front' ? frontStart : 0; index < segments; index += 2) {
      const a = samples[index];
      const b = samples[index + 2];
      const sideX = (a.sideX + b.sideX) * 0.5;
      const sideY = (a.sideY + b.sideY) * 0.5;
      const left = texture.width * index / segments;
      const width = texture.width * 2 / segments;
      ctx.save();
      ctx.transform(b.x - a.x, b.y - a.y, sideX * 2, sideY * 2, a.x - sideX, a.y - sideY);
      ctx.drawImage(texture, left, 0, width, texture.height, -0.16, -0.10, 1.32, 1.20);
      ctx.restore();
    }
  }
  ctx.restore();
  ctx.stroke(outline);
  ctx.restore();
}

export function drawOrnateDragonFace(
  ctx: CanvasRenderingContext2D,
  bodyImage: HTMLImageElement,
  expressionImage: HTMLImageElement | undefined,
  gazeX: number,
  gazeY: number,
): void {
  if (drawExpressionPatch(ctx, expressionImage, faceRectangle)) return;

  const opacity = Math.min(1, Math.hypot(gazeX, gazeY) / 1.5);
  if (opacity < 0.02) return;
  const dx = gazeX * 4;
  const dy = gazeY * 3;
  for (const { iris, points } of [
    { iris: 394, points: [326, 663, 350, 619, 426, 623, 447, 655, 429, 700, 369, 721, 332, 690] },
    { iris: 614, points: [553, 655, 574, 621, 650, 617, 678, 661, 674, 690, 623, 721, 573, 699] },
  ]) {
    const [outerX, outerY, topX, topY, top2X, top2Y, innerX, innerY, bottomX, bottomY, bottom2X, bottom2Y, edgeX, edgeY] = points;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.beginPath();
    ctx.moveTo(outerX, outerY);
    ctx.bezierCurveTo(topX, topY, top2X, top2Y, innerX, innerY);
    ctx.bezierCurveTo(bottomX, bottomY, bottom2X, bottom2Y, edgeX, edgeY);
    ctx.closePath();
    ctx.clip();
    const sclera = ctx.createLinearGradient(0, 627, 0, 711);
    sclera.addColorStop(0, '#c1a9ce');
    sclera.addColorStop(1, '#fff8fa');
    ctx.fillStyle = sclera;
    ctx.fillRect(iris - 90, 620, 180, 110);
    ctx.beginPath();
    ctx.ellipse(iris + dx, 666 + dy, 46, 44, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(bodyImage, dx, dy, ornateDragonArt.width, ornateDragonArt.height);
    ctx.restore();
  }
}


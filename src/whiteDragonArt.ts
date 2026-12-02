import bodyUrl from './assets/white-dragon/body.webp';

// Coordinates refer to the source illustration before encoding at half size.
const width = 1130;
const height = 1392;
const eyes = [
  { x: 456, y: 569, inner: 502, outer: 386, top: 516, bottom: 612 },
  { x: 674, y: 563, inner: 621, outer: 739, top: 507, bottom: 609 },
];

export const whiteDragonArt = {
  bodyUrl,
  width,
  height,
  eyes: eyes.map(({ x, y }) => [x / width, y / height] as const),
  shoulders: [[0.426, 0.555], [0.575, 0.555]] as const,
  tailRoot: [0.584, 0.651] as const,
};

export function drawWhiteDragonFace(
  ctx: CanvasRenderingContext2D,
  body: HTMLImageElement,
  expression: 'idle' | 'blink' | 'shy' | 'happy',
  gazeX: number,
  gazeY: number,
): void {
  const closed = expression === 'blink' || expression === 'happy';
  const gazeAlpha = Math.min(1, Math.hypot(gazeX, gazeY) / 1.4);
  if (!closed && gazeAlpha < 0.02 && expression !== 'shy') return;

  ctx.save();
  for (const eye of eyes) {
    const { x, y, inner, outer, top, bottom } = eye;
    const side = Math.sign(outer - inner);
    ctx.save();
    ctx.beginPath();
    if (closed) {
      ctx.moveTo(outer + side * 43, y - 30);
      ctx.quadraticCurveTo(outer + side * 14, y - 44, outer + side * 20, top - 17);
      ctx.bezierCurveTo(x + side * 24, top - 20, x - side * 26, top - 20, inner - side * 12, top + 26);
      ctx.quadraticCurveTo(inner - side * 5, bottom + 8, x, bottom + 9);
      ctx.quadraticCurveTo(outer + side * 8, bottom, outer + side * 43, y - 30);
    } else {
      ctx.moveTo(outer, y - 17);
      ctx.bezierCurveTo(x + side * 29, top - 5, x - side * 29, top - 5, inner, y - 19);
      ctx.bezierCurveTo(inner, bottom - 20, x - side * 18, bottom + 2, x, bottom);
      ctx.quadraticCurveTo(outer, bottom - 6, outer, y - 17);
    }
    ctx.closePath();
    ctx.clip();

    if (closed) {
      const skin = ctx.createLinearGradient(0, top - 10, 0, bottom + 8);
      skin.addColorStop(0, '#f9d7d1');
      skin.addColorStop(0.55, '#ffe1d8');
      skin.addColorStop(1, '#fccdca');
      ctx.fillStyle = skin;
      ctx.fillRect(x - 120, top - 40, 240, bottom - top + 55);

      ctx.strokeStyle = '#603d47';
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(outer + side * 3, y + 3);
      ctx.quadraticCurveTo(x, y + (expression === 'happy' ? -36 : 29), inner - side * 3, y + 5);
      ctx.stroke();
    } else if (gazeAlpha >= 0.02) {
      ctx.globalAlpha = gazeAlpha;
      const sclera = ctx.createLinearGradient(0, top, 0, bottom);
      sclera.addColorStop(0, '#bc9bad');
      sclera.addColorStop(0.42, '#f0dbe1');
      sclera.addColorStop(1, '#fdf4f3');
      ctx.fillStyle = sclera;
      ctx.fillRect(x - 90, top - 10, 180, bottom - top + 20);

      // Keep the painted iris and highlights when she looks toward the keyboard or mouse.
      const dx = gazeX * 4.0;
      const dy = gazeY * 3.0;
      ctx.beginPath();
      ctx.ellipse(x + dx, y + dy, 42, 43, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(body, dx, dy, width, height);
    }
    ctx.restore();
  }

  if (expression === 'happy' || expression === 'shy') {
    ctx.fillStyle = '#fce0db';
    ctx.beginPath();
    ctx.ellipse(565, 647, 23, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b4d61';
    ctx.strokeStyle = '#8b4d61';
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (expression === 'happy') {
      ctx.moveTo(544, 641);
      ctx.quadraticCurveTo(565, 646, 586, 641);
      ctx.quadraticCurveTo(570, 679, 544, 641);
      ctx.fill();
    } else {
      ctx.moveTo(554, 649);
      ctx.quadraticCurveTo(565, 640, 575, 649);
      ctx.stroke();
    }
  }
  ctx.restore();
}

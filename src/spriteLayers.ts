export type Point = { x: number; y: number };
export type AtlasPiece = {
  rectangle: readonly [number, number, number, number];
  anchor: Point;
  tip: Point;
};

function drawAtlasPiece(
  ctx: CanvasRenderingContext2D,
  atlas: HTMLImageElement,
  piece: AtlasPiece,
  origin: Point,
  target: Point,
  lengthScale: number,
  widthScale: number,
): void {
  const { anchor, tip, rectangle: [x, y, w, h] } = piece;
  const dx = tip.x - anchor.x;
  const dy = tip.y - anchor.y;
  const axis = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(origin.x, origin.y);
  ctx.rotate(Math.atan2(target.y - origin.y, target.x - origin.x));
  ctx.scale(lengthScale, widthScale);
  ctx.rotate(-axis);
  ctx.drawImage(atlas, x, y, w, h, x - anchor.x, y - anchor.y, w, h);
  ctx.restore();
}

export function drawDressedArm(
  ctx: CanvasRenderingContext2D,
  atlas: HTMLImageElement,
  piece: AtlasPiece,
  origin: Point,
  target: Point,
  maximumReach: number,
  squash: number,
  widthScale = 0.24,
): void {
  const reach = Math.min(maximumReach, Math.hypot(target.x - origin.x, target.y - origin.y));
  const length = Math.max(18, reach - squash * 2.5)
    / Math.hypot(piece.tip.x - piece.anchor.x, piece.tip.y - piece.anchor.y);
  drawAtlasPiece(ctx, atlas, piece, origin, target, length, widthScale * (1 + squash * 0.18));
}

const expressionCanvases = new WeakMap<HTMLImageElement, HTMLCanvasElement>();

export function drawExpressionPatch(
  ctx: CanvasRenderingContext2D,
  expressionImage: HTMLImageElement | undefined,
  rectangle: readonly [number, number, number, number],
): boolean {
  if (expressionImage?.complete && expressionImage.naturalWidth > 0) {
    let patch = expressionCanvases.get(expressionImage);
    if (!patch) {
      patch = document.createElement('canvas');
      patch.width = expressionImage.naturalWidth;
      patch.height = expressionImage.naturalHeight;
      const brush = patch.getContext('2d');
      if (!brush) return false;
      brush.drawImage(expressionImage, 0, 0);
      // Feather the edges so the face patch blends into the stationary hair and cheek.
      brush.globalCompositeOperation = 'destination-in';
      for (const [x, y] of [[patch.width, 0], [0, patch.height]]) {
        const gradient = brush.createLinearGradient(0, 0, x, y);
        gradient.addColorStop(0, '#0000');
        gradient.addColorStop(0.06, '#000');
        gradient.addColorStop(0.94, '#000');
        gradient.addColorStop(1, '#0000');
        brush.fillStyle = gradient;
        brush.fillRect(0, 0, patch.width, patch.height);
      }
      expressionCanvases.set(expressionImage, patch);
    }
    ctx.drawImage(patch, ...rectangle);
    return true;
  }

  return false;
}

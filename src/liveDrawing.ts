type Stroke = {
  path: Path2D;
  length: number;
  start: number;
  duration: number;
  transform: DOMMatrix;
  color: CanvasRenderingContext2D["strokeStyle"];
  width: number;
  fill?: string;
};

export type Pen = {
  ctx: CanvasRenderingContext2D;
  draw: (path: string, fill?: string, width?: number) => void;
  lift?: () => void;
};
type Scene = (pen: Pen, phase: number) => void;

// Keep the same small deviations along a stroke as its endpoints move.
// Longer bends come from the wrist, shorter ones from the nib.
function sketch(measure: SVGPathElement, length: number, rest: number, seed: number) {
  const path = new Path2D();
  const steps = Math.ceil(rest / 4);
  const drift = (u: number) =>
    1.45 * Math.sin(u * 0.061 + seed + Math.sin(u * 0.029)) +
    0.62 * Math.sin(u * 0.21 + seed * 4) +
    0.46 * Math.sin(u * 1.72 + seed * 7);
  for (let i = 0; i <= steps; i++) {
    const d = (i * rest) / steps;
    const point = measure.getPointAtLength((i * length) / steps);
    const scale = Math.min(1, d / 9, (rest - d) / 9);
    const x = point.x + drift(d) * scale;
    const y = point.y + drift(d + 91) * scale;
    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  }
  return path;
}

function mark(
  ctx: CanvasRenderingContext2D,
  path: Path2D,
  width: number,
  fill?: string,
) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(path);
  }
  ctx.lineWidth = width;
  ctx.stroke(path);
}

// Record the opening pose once. A pen lift starts a fresh path so the
// canvas dash cannot restart on several disconnected contours at once.
export function liveDrawing(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  pose: number,
  duration: number,
  period?: number,
) {
  const strokes: Stroke[] = [];
  const measure = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "path",
  );
  let total = 0;
  const cache = new Map<number, { part: string; path: Path2D; length: number; width: number; rest: number }>();
  let index = 0;
  function trace(part: string, width: number) {
    const id = index++;
    const cached = cache.get(id);
    if (cached?.part === part) return cached;
    measure.setAttribute("d", part);
    const length = measure.getTotalLength();
    const rest = cached?.rest ?? length;
    const path = period && rest > 20
      ? sketch(measure, length, rest, id * 2.37)
      : new Path2D(part);
    if (period) width *= 1 + 0.17 * Math.sin(id * 4.2 + 1);
    const stroke = { part, path, length, width, rest };
    cache.set(id, stroke);
    return stroke;
  }
  scene(
    {
      ctx,
      lift() {
        total += 16;
      },
      draw(d, fill, width = 3.6) {
        for (const part of d.trim().split(/(?=M)/)) {
          const stroke = trace(part, width);
          const length = stroke.length;
          const cost = Math.pow(length, 0.81);
          strokes.push({
            path: stroke.path,
            transform: ctx.getTransform(),
            color: ctx.strokeStyle,
            length,
            width: stroke.width,
            fill,
            start: total,
            duration: cost,
          });
          total += cost + 3;
        }
      },
    },
    pose,
  );

  // Keep the last visible pose so reversing a swaying branch starts at
  // its actual position, even after several ambient animation loops.
  const visible: Stroke[] = [];
  const moving: Pen = {
    ctx,
    draw(d, fill, width = 3.6) {
      for (const part of d.trim().split(/(?=M)/)) {
        const stroke = trace(part, width);
        visible[index - 1] = {
          ...strokes[index - 1], ...stroke, transform: ctx.getTransform(), fill,
        };
        mark(ctx, stroke.path, stroke.width, fill);
      }
    },
  };
  return (time: number, rewind = false) => {
    if (time < 0) return;
    if (period && time >= duration && !rewind) {
      index = 0;
      scene(moving, (pose + (time - duration) / period) % 1);
      return;
    }
    const distance = (total * time) / duration;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = "round";
    for (const s of rewind && visible.length ? visible : strokes) {
      if (distance <= s.start) break;
      ctx.setTransform(s.transform);
      ctx.strokeStyle = s.color;
      const progress = (distance - s.start) / s.duration;
      if (progress >= 1) {
        mark(ctx, s.path, s.width, s.fill);
      } else {
        // Ease into each contour. Colour only lands once the outline closes.
        const nib =
          progress - (0.12 * Math.sin(2 * Math.PI * progress)) / (2 * Math.PI);
        ctx.setLineDash([nib * s.length, s.length + 1]);
        mark(ctx, s.path, s.width);
        break;
      }
    }
    ctx.restore();
  };
}

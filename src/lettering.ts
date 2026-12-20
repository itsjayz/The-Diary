import type { Pen } from "./liveDrawing";

// Centre lines traced from the user's "download (17).jpg" specimen.
// Each M lifts the pen. Advances include room for the overhanging strokes.
// The chart omits punctuation, so the comma and period follow the same nib weight.
const letters: Record<string, [number, string, number?]> = {
  I: [20, "M2 -31 L15 -34 M8 -32 Q8 -16 11 -3 M2 -1 L18 -4", 3.5],
  T: [
    43,
    "M18 1 Q14 -18 17 -31 M-2 -28 Q3 -31 19 -31 L38 -34 Q40 -34 40 -32",
    3.8,
  ],
  Y: [32, "M1 -31 Q6 -28 13 -18 Q17 -24 26 -34 M13 -18 Q14 -10 13 0", 3.6],
  P: [34, "M5 -35 Q5 -18 9 0 M0 -29 Q14 -35 30 -32 Q28 -27 7 -19", 3.8],
  F: [32, "M3 -33 Q2 -22 3 0 M0 -30 Q10 -35 27 -35 M0 -18 L24 -21", 3.7],
  a: [21, "M1 -17 Q6 -23 10 -21 Q14 -18 14 -2 M13 -13 L0 -3 Q9 -5 16 -8"],
  b: [25, "M1 -26 Q2 -10 5 0 Q17 -4 21 -12 Q18 -15 5 -7", 3.1],
  c: [25, "M12 -12 L10 -14 Q4 -13 1 -3 Q0 1 5 0 L21 -7"],
  d: [24, "M18 -17 C15 -12 -2 -7 2 -2 Q5 2 17 -7 M17 -25 Q15 -22 18 0"],
  e: [23, "M3 -11 L13 -14 Q8 -20 6 -18 C-1 -13 -2 -2 5 0 Q10 1 18 -7", 2.6],
  f: [23, "M18 -24 Q14 -29 9 -22 Q6 -18 9 0 M0 -7 Q9 -12 18 -13"],
  g: [22, "M17 -15 Q14 -20 5 -12 Q-6 -1 3 -4 L14 -13 C12 -6 20 8 5 4"],
  h: [23, "M2 -26 L2 0 Q10 -20 15 -13 Q18 -9 17 0"],
  i: [10, "M4 -16 L5 -1 M4 -26 l1 0"],
  j: [16, "M10 -19 Q12 0 11 2 Q9 6 1 -2 M8 -26 l2 1"],
  k: [24, "M1 -24 Q2 -11 2 2 M10 -14 L2 -3 Q13 -7 21 -9", 2.7],
  l: [10, "M3 -24 Q4 -18 4 1", 3.5],
  m: [31, "M2 -20 Q0 -10 1 0 C2 -17 13 -25 12 -8 L13 -1 Q22 -24 25 -13 L27 -3"],
  n: [21, "M3 -19 Q2 -14 2 0 C3 -9 14 -23 15 -16 Q18 -7 16 0", 3.2],
  o: [25, "M7 -17 C-9 -1 4 5 18 -9 C29 -19 13 -20 3 -14"],
  p: [22, "M5 -17 Q4 -9 6 5 M1 -15 Q10 -20 17 -18 L4 -7", 3.2],
  q: [22, "M15 -18 Q12 -23 2 -13 Q-2 -6 14 -16 L13 4"],
  r: [22, "M2 -19 Q0 -14 3 -1 M2 -9 Q9 -17 16 -19"],
  s: [30, "M22 -19 Q13 -15 2 -6 Q-1 -3 8 -5 Q19 -8 26 -8 L13 0", 3.1],
  t: [27, "M12 -33 Q10 -20 11 -2 M1 -14 Q12 -16 22 -19", 3.1],
  u: [26, "M4 -16 Q0 2 4 1 Q8 0 23 -18 Q21 -7 21 1", 3.2],
  v: [22, "M1 -18 Q4 -5 8 0 L15 -20 L17 -20"],
  w: [32, "M1 -16 L4 -1 Q12 -22 13 -16 L20 -2 L27 -19", 3.1],
  x: [23, "M3 -18 L18 -3 M1 -1 Q8 -11 18 -18"],
  y: [22, "M6 -18 Q-1 -8 4 -6 Q10 -6 16 -19 Q14 9 7 2", 2.7],
  z: [23, "M2 -19 L17 -20 Q7 -12 3 -1 L20 -5 M1 -9 L19 -12"],
  ",": [10, "M3 -2 Q5 1 1 6", 3.1],
  ".": [9, "M3 -1 l0.65 0", 3.5],
  " ": [15, ""],
};

export function lettering(
  { ctx, draw, lift }: Pen,
  words: string,
  x: number,
  y: number,
  seed: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.012);
  ctx.scale(0.94, 1.04);
  ctx.strokeStyle = "#252323";
  ctx.lineJoin = ctx.lineCap = "round";
  let cursor = 0;
  for (const [index, letter] of [...words].entries()) {
    const i = index + seed;
    const [advance, path, weight = 2.95] = letters[letter];
    if (path) {
      ctx.save();
      ctx.translate(
        cursor,
        Math.sin(i * 1.3) * 1.05 + Math.sin(i * 0.33) * 1.25,
      );
      ctx.rotate(Math.sin(i * 4.22) * 0.027);
      ctx.scale(1 + 0.035 * Math.sin(i * 11), 1 + 0.045 * Math.sin(i * 8));
      draw(path, undefined, weight + 0.12 * Math.sin(i * 1.84));
      ctx.restore();
    } else lift?.();
    cursor += advance + Math.cos(i * 5.4) * 0.55;
  }
  ctx.restore();
}

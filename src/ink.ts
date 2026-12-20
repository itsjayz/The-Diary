import type { Pen } from "./liveDrawing";
const tau = Math.PI * 2;
const { sin, cos } = Math;

function offset(p: Pen, x: number, y: number) {
  const { ctx } = p;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = "#252122";
}

// A gap between two stands of trees forms the entrance to the path.
export function forest(p: Pen, t: number) {
  const { ctx, draw } = p;
  const a = t * tau,
    wind = sin(a) * 6;
  offset(p, 63, 145);
  ctx.save();
  ctx.translate(251, 80 + 5 * cos(a));
  ctx.rotate(-0.27);
  draw(
    "M-5 -33 C-17 -19 -19 13 15 22 Q23 24 29 21 C9 47 -38 32 -35 -3 Q-32 -27 -5 -33",
    undefined,
    2.8,
  );
  ctx.restore();

  // Uneven, interrupted strokes running up the trunks into the crown.
  draw(
    `M-1 243 Q55 241 75 222 C90 208 94 150 83 120 Q76 97 55 82 L${27 + wind} 48 M82 118 Q71 105 50 101 L24 86 M54 83 L${43 + wind} 42`,
    undefined,
    3.1,
  );
  draw(
    `M68 90 C84 107 87 94 89 80 L${81 + wind} 27 M89 80 Q85 54 ${116 + wind} 17 M90 72 L${106 + wind} 62 L${133 + wind} 32 M98 66 L100 32`,
    undefined,
    2.4,
  );
  draw(
    "M113 218 C98 201 99 162 96 145 Q89 114 105 87 L133 66 M100 96 Q136 87 162 53 M132 81 L164 77",
    undefined,
    3.4,
  );
  draw(
    "M43 233 Q58 173 28 128 M48 188 L63 151 M9 202 L25 239 M89 203 Q101 213 86 228",
    undefined,
    2,
  );
  draw(
    `M126 228 Q154 206 151 146 Q146 111 131 99 M151 151 L166 107 L${199 + wind} 75 M166 107 L165 92 M151 158 Q159 140 182 133 L206 110 M154 181 L179 164`,
    undefined,
    2.7,
  );
  draw(
    "M179 207 L184 165 L188 134 M181 187 L200 171 M198 202 L203 182",
    undefined,
    1.9,
  );
  draw(
    `M457 252 Q405 239 387 224 C364 205 373 168 380 134 Q390 102 432 70 L${449 + wind} 37 M391 111 L${400 + wind} 52 M409 90 L435 84 M423 77 L${423 + wind} 23`,
    undefined,
    3,
  );
  draw(
    `M359 222 Q347 184 363 126 C371 102 352 86 336 66 Q325 52 ${319 + wind} 19 M360 96 L317 68 L${297 + wind} 42 M350 83 L347 44 M364 126 Q365 68 379 39 L${373 + wind} 12 M376 49 L${398 + wind} 20`,
    undefined,
    2.8,
  );
  draw(
    "M315 209 Q326 179 312 148 L278 114 M318 162 Q303 117 311 97 M318 169 L344 122 M278 200 L276 174 L259 146 M276 174 L293 134 M420 234 Q414 188 439 152 M421 192 L409 164",
    undefined,
    2.3,
  );
  draw(
    "M41 256 Q87 224 142 224 Q184 223 223 197 M254 196 Q285 195 322 213 Q345 222 386 226 M139 242 l15 -5 M177 228 l5 -2 M325 226 l34 9",
    undefined,
    2.2,
  );
  draw(
    "M218 205 C214 220 165 235 214 252 Q261 269 171 309 M242 191 C282 204 191 225 249 238 C315 253 279 287 251 300",
    undefined,
    2.8,
  );
  draw(
    "M87 138 q10 52 -7 78 l-12 11 M94 174 q1 37 8 42 M364 143 q-11 48 3 76 l-8 -9 M372 205 l7 16 M138 221 q12 -3 19 -22 M313 204 l-6 -8",
    undefined,
    1.9,
  );
  draw(
    "M119 222 l-9 -14 M123 223 l-4 -9 M128 221 l3 -10 M322 212 l8 -15 M328 211 l7 -8 M336 214 l2 -5 M281 254 l2 6 M275 278 l-5 6",
    undefined,
    1.7,
  );
  for (const [i, [x, y]] of [
    [50, 93],
    [114, 56],
    [162, 65],
    [204, 95],
    [334, 62],
    [367, 47],
    [411, 60],
    [427, 100],
    [311, 119],
    [135, 119],
    [383, 119],
    [292, 142],
  ].entries()) {
    ctx.save();
    ctx.translate(x + sin(a + i) * 3, y + 2 * cos(a * 2 + i));
    ctx.rotate(i * 2 + 0.4 * sin(a + i));
    draw("M0 0 q1 -10 14 -12 Q9 -1 0 0", undefined, 2.1);
    ctx.restore();
  }
  // Back to the reader, one boot on the bend and the other mid-step.
  ctx.save();
  ctx.translate(227, 210);
  draw("M-10 -28 L-8 -4 L-3 -3 L1 -23 L7 -10 L12 -13 L9 -30 Z M-8 -6 L-12 0 L-2 0 L-3 -6 Z M7 -12 L9 -6 L15 -9 L12 -15 Z", "#312c2b", 2);
  ctx.translate(sin(a) * 1.4, cos(2 * a));
  draw("M-6 -65 C-16 -76 -9 -89 1 -88 Q14 -86 9 -74 L5 -64 Z", "#302a29", 2.2);
  draw("M-6 -81 Q-1 -86 5 -83", undefined, 1.5);
  draw("M-7 -67 Q-17 -65 -17 -54 L-20 -35 L-15 -33 L-10 -49 L-15 -26 Q-3 -21 15 -26 L10 -48 L16 -36 L20 -39 Q17 -62 10 -65 L6 -67 Z", "#eee9e3", 2.6);
  draw("M-9 -64 Q-2 -47 10 -64 M0 -54 L-1 -31 M-14 -34 L-12 -28 M8 -39 l4 9 M-19 -34 l2 5 M19 -38 l2 5", undefined, 1.8);
  const flutter = 5 * sin(2 * a);
  draw(`M-8 -70 Q1 -66 9 -71 L10 -65 L-7 -63 Q-20 -64 -27 ${-57 + flutter} L-45 ${-59 + flutter} Q-38 ${-66 + flutter} -31 ${-64 + flutter} Q-20 -70 -8 -70Z`, "#8b4438", 1.7);
  ctx.restore();
  const fall = (t + 0.15) % 1;
  ctx.translate(133 + 45 * fall + 14 * sin(2 * tau * fall), 97 + 133 * fall);
  ctx.rotate(fall * 9);
  ctx.scale(sin(Math.PI * fall), sin(Math.PI * fall));
  draw("M-10 0 Q0 -10 11 -1 Q-1 7 -10 0", "#282624", 1.6);
  ctx.restore();
}

export function sea(p: Pen, t: number) {
  const { ctx, draw } = p;
  const a = t * tau;
  offset(p, 125, 558);
  const lift = sin(a) * 17,
    reach = 18 * cos(a);
  const y = 234 + 9 * sin(a * 2),
    tilt = 0.15 * cos(a * 2);
  const x = 145 + 8 * sin(a);
  draw(
    `M-14 245 C43 259 60 ${y - 9} ${x} ${y} C${x + 107} ${y + tilt * 80} ${444 + reach} ${90 + lift} ${312 + reach} ${84 + lift}
  C${258 + reach} ${82 + lift} ${236 + reach} ${119 + lift} ${185 + reach} ${120 + lift}
  C${209 + reach} ${110 + lift} ${218 + reach} ${88 + lift} ${202 + reach} ${91 + lift}
  Q${174 + reach} ${103 + lift} ${151 + reach} ${96 + lift}
  Q${180 + reach} ${90 + lift} ${191 + reach} ${70 + lift}
  C${148 + reach} ${84 + lift} ${136 + reach} ${62 + lift} ${109 + reach} ${76 + lift}
  C${159 + reach} ${26 + lift} ${195 + reach} ${56 + lift} ${233 + reach} ${35 + lift}
  C${394 + reach} ${-38 + lift} 452 167 551 180`,
    undefined,
    3.2,
  );
  ctx.save();
  ctx.translate(29 + 6 * sin(a), 245 + 2 * sin(2 * a));
  ctx.rotate(-0.13 + tilt);
  ctx.scale(0.76, 0.76);
  draw(
    "M-34 -16 L-17 -1 L13 0 L35 -20 L-2 -6 L-34 -16 M-14 -10 L-5 -29 L12 -11 M-5 -28 L-2 -6",
    undefined,
    2.9,
  );
  ctx.restore();
  // The swimmer rises with the waterline, reaching back towards the boat.
  ctx.save();
  ctx.translate(x + 9, y);
  ctx.save();
  ctx.translate(0, 4 * sin(2 * a + 1));
  ctx.rotate(0.13 * sin(2 * a));
  draw("M-14 -2 L-12 -10 Q-22 -10 -23 -18 L-28 -21 L-23 -24 L-22 -30 Q-19 -43 -4 -43 C18 -45 23 -23 13 -12 L12 -2", "#eee9e3", 2.5);
  draw("M-23 -32 Q-18 -46 -5 -46 C12 -48 21 -36 19 -24 Q19 -15 12 -10 L3 -16 Q5 -26 -3 -22 L-8 -33 Q-18 -31 -23 -32Z", "#292527", 2);
  draw("M-21 -27 l5 -2 M-22 -16 l5 -2 M-17 -41 q9 -9 18 -7 M-29 -2 l17 -4 M12 -6 l13 3", undefined, 2);
  ctx.restore();
  ctx.save();
  ctx.translate(-43, -2);
  ctx.rotate(-0.28 + 0.17 * sin(2 * a));
  draw("M-8 0 Q-12 -22 -9 -39 L-7 -61 L-13 -73 Q-15 -80 -11 -77 L-5 -70 L-7 -89 Q-5 -94 -3 -89 L0 -75 L1 -96 Q5 -99 5 -92 L6 -75 L10 -91 Q15 -94 13 -85 L11 -70 L17 -80 Q21 -82 19 -75 L12 -61 Q4 -54 5 -46 L10 -3", "#ede8e2", 2.5);
  draw("M-4 -49 Q-1 -31 -4 -21 M-5 -63 l5 4 M-7 -13 l4 -6", undefined, 1.6);
  ctx.restore();
  draw("M-84 -3 Q-68 4 -57 -4 Q-48 -11 -38 -3 T-17 -4 Q-9 -9 3 -4 T27 -6 M-53 11 q16 -5 26 -1 M-13 15 l24 -4 M-74 -14 l-8 -12 M-69 -25 l-2 -10 M31 -21 l8 -11 M35 -13 l9 -4", undefined, 2.6);
  ctx.restore();
  draw(
    `M${171 + reach} ${65 + lift} C${258 + reach} ${64 + lift} ${336 + reach} ${-51 + lift} 451 133 M${259 + reach} ${67 + lift} C${414 + reach} ${14 + lift} 428 218 201 ${263 + lift * 0.5}`,
    undefined,
    2.1,
  );
  draw(
    `M344 ${91 + lift} C${385 + reach} ${132 + lift} 319 198 263 213 M402 ${123 + lift} Q405 182 347 222 M482 184 Q442 151 436 138`,
    undefined,
    2,
  );
  for (let i = 0; i < 5; i++) {
    const phase = (t + i * 0.187) % 1;
    ctx.save();
    ctx.translate(
      176 + reach - 106 * phase - 12 * i,
      68 + lift + 65 * phase * phase - 54 * sin(Math.PI * phase),
    );
    ctx.rotate(0.2 + phase * 2);
    const k = 0.9 * sin(Math.PI * phase);
    ctx.scale(k, k);
    draw("M-6 1 Q4 -7 9 0 Q5 5 -6 1", undefined, 2.5);
    ctx.restore();
  }
  draw(
    `M27 272 q34 ${7 * sin(a)} 71 -5 t77 -5 M102 294 q43 ${-12 + sin(a) * 8} 80 -3 M286 280 q73 -15 115 -53 M378 265 q43 -17 56 -37`,
    undefined,
    2.3,
  );
  ctx.restore();
}

// A solitary light beneath a moon much larger than the house.
export function night(p: Pen, t: number) {
  const { ctx, draw } = p;
  offset(p, 132, 150);
  const phase = t * tau;
  ctx.save();
  ctx.translate(282 + 9 * sin(phase), 104 + 7 * cos(phase));
  draw(
    "M-16 -84 Q-48 -80 -64 -57 C-95 -25 -92 30 -61 59 Q-36 88 -3 84 C42 89 89 51 86 -6 Q83 -43 58 -64 C39 -79 10 -91 -29 -82",
    undefined,
    2.8,
  );
  draw("M-71 30 Q-62 55 -37 66 M-63 31 l6 11 M49 -55 l7 7 M-83 -30 Q-70 -78 -22 -87 M51 70 Q82 49 83 18", undefined, 1.6);
  ctx.restore();
  draw(
    "M-8 272 C50 273 80 249 128 246 Q212 232 280 260 Q375 291 500 245 M209 256 q61 17 90 29 M362 284 q50 -1 85 -13",
    undefined,
    3,
  );
  draw(
    "M109 249 L112 206 L135 179 L167 211 L164 243 M101 214 L135 176 L181 181 L212 210 L162 209 M207 209 L205 245 M106 241 L108 222",
    undefined,
    3,
  );
  draw(
    "M175 181 L175 165 L187 166 L186 186 M139 182 L179 184 L205 207 L165 206 Z",
    "#302b28",
    2,
  );
  draw("M172 211 L205 212 L205 242 L172 241 Z", "#302b28", 1.7);
  draw("M126 215 L145 214 L146 231 L126 232 Z", "#efbd62", 2.6);
  draw("M135 216 L136 231 M127 223 L144 222", undefined, 1.8);
  draw(
    "M72 255 l-6 -11 M73 253 l4 -16 M85 251 l2 -6 M220 245 l2 -8 M230 247 l5 -4 M90 266 l21 -4",
    undefined,
    2.3,
  );
  const drift = 10 * sin(phase);
  draw(
    `M181 153 C${190 + drift} 130 ${128 + drift} 135 ${143 + drift} 110 C${155 + drift} 91 ${173 + drift} 117 ${147 + drift} 115 Q${121 + drift} 115 ${95 + 2 * drift} 85`,
    undefined,
    2.1,
  );
  for (const [i, [x, y]] of [
    [42, 124],
    [86, 42],
    [173, 67],
    [397, 72],
    [467, 125],
    [343, 209],
    [60, 190],
  ].entries()) {
    const r = 5 + 3.5 * cos(i * 1.8 + 2 * phase);
    draw(
      `M${x} ${y - r} q-1 ${r} ${-r * 0.75} ${r} q${r * 0.75} 0 ${r * 0.75} ${r} q0 ${-r} ${r * 0.75} ${-r} Q${x} ${y} ${x} ${y - r}`,
      undefined,
      1.9,
    );
  }
  ctx.restore();
}

export function daylight(p: Pen, t: number) {
  const { ctx, draw } = p;
  offset(p, 205, 573);
  const phase = t * tau;
  const x = 209 + 13 * cos(phase),
    y = 125 + 4 * sin(phase);
  draw(
    `M208 326 Q231 249 ${x + 6} ${y + 40} M215 326 Q238 251 ${x + 12} ${y + 39}`,
    undefined,
    3,
  );
  draw(
    "M224 280 Q193 256 157 263 C110 274 79 231 55 214 C118 235 159 180 207 248 L224 280 M215 268 Q183 243 152 245 L101 242 M152 245 l19 -11 M135 244 l19 10",
    undefined,
    2.5,
  );
  draw(
    "M226 237 C258 170 324 219 381 167 C354 241 302 243 267 232 Q245 227 226 242 M232 232 Q260 212 295 214 L344 199 M276 213 l23 12 M296 213 l16 -10",
    undefined,
    2.6,
  );
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.18 + 0.18 * cos(phase));
  ctx.scale(0.87 + 0.05 * sin(phase), 1);
  draw("M0 -40 C49 -40 58 29 14 39 C-43 53 -63 -32 0 -40Z", undefined, 3);
  for (let i = 0; i < 19; i++) {
    ctx.save();
    ctx.rotate((tau * i) / 19 + 0.062 * sin(i * 5));
    const bend = 12 * sin(i * 2.5) + 5 * cos(phase + i);
    const h = 88 + 15 * sin(i * 8) + 4 * cos(phase + i * 0.5);
    draw(
      `M-6 -40 C-24 -60 ${bend} ${-h + 10} ${bend} ${-h} Q${19 + bend} -66 7 -40`,
      undefined,
      2.6,
    );
    if (i % 3 !== 0) draw(`M0 -43 q-3 -8 ${bend} -23`, undefined, 1.65);
    ctx.restore();
  }
  for (let i = 1; i <= 54; i++) {
    const a = i * 2.4 + 0.12 * cos(i * 4),
      r = 4.5 * Math.sqrt(i) + 2 * sin(i * 7);
    draw(`M${cos(a) * r} ${sin(a) * r} l1.4 1.7`, undefined, 2.6);
  }
  ctx.restore();
  ctx.save();
  ctx.translate(416, 83 + 9 * cos(phase));
  draw("M7 -36 C41 -32 49 27 9 36 Q-21 43 -33 16 C-47 -19 -21 -42 12 -35 M-37 11 Q-32 33 -12 37", undefined, 2.6);
  for (let i = 0; i < 13; i++) {
    ctx.rotate(tau / 13 + 0.09 * sin(i * 3.3));
    draw(`M0 -49 l1 ${-9 - 6 * sin(phase + i * 4)}`, undefined, 2.2);
  }
  ctx.restore();
  draw(
    "M71 326 Q132 314 207 326 Q254 335 324 326 M338 324 l25 -2",
    undefined,
    2.3,
  );
  ctx.restore();
}

// A heartbeat releases a drop, then a ring spreads across the water.
export function heart(p: Pen, t: number) {
  const { ctx, draw } = p;
  offset(p, 94, 150);
  const cycle = (t * 3) % 1;
  const beat = Math.pow(Math.max(0, cos(tau * cycle)), 8);
  ctx.save();
  ctx.translate(202, 117);
  ctx.rotate(-0.19);
  ctx.scale(1 + 0.035 * beat, 1 + 0.055 * beat);
  // Arch of the aorta and the vessels disappearing behind it.
  draw("M-38 -30 Q-57 -62 -32 -83 L-41 -104 L-30 -108 L-20 -88 L-10 -90 L-10 -111 L2 -111 L3 -89 L14 -86 L24 -105 L35 -98 L26 -78 Q52 -66 46 -32 L24 -30 Q27 -69 -4 -65 Q-26 -64 -15 -35", undefined, 3);
  draw("M-52 -16 L-63 -61 L-82 -54 Q-69 -21 -75 -4 M34 -19 L70 -32 L75 -18 L57 -9 M-33 -67 Q-25 -80 -12 -79 M7 -79 Q25 -76 32 -61 M32 -54 l3 9", undefined, 2.4);
  draw("M-27 -17 C-35 -41 -5 -46 14 -43 Q40 -39 66 -62 L76 -43 C54 -21 23 -29 14 -8 L9 9 M67 -61 Q62 -50 76 -43 M2 -35 Q25 -32 45 -42", undefined, 3);
  draw("M-29 -25 C-59 -42 -91 -5 -77 31 Q-69 55 -42 70 C-21 82 6 84 24 102 Q38 114 49 88 C67 49 92 -7 39 -23 Q17 -26 10 1 M-72 7 Q-65 -27 -30 -17 C-7 -11 -11 10 9 27 Q25 44 24 72", undefined, 3.3);
  draw("M-32 -15 Q-33 5 -15 18 L-20 41 L-9 59 M-16 18 Q-39 18 -56 37 M-41 26 L-45 14 M-20 41 L-34 53 M9 28 Q33 15 33 -3 L51 -10 M28 13 Q50 21 57 9 M19 45 L42 40 L55 25 M43 40 L46 59 M23 66 L35 78", undefined, 2.1);
  draw("M-70 24 l15 20 M-58 31 l19 24 M-51 45 l21 18 M-37 55 l20 13 M-17 64 l15 9 M12 79 l13 12 M40 85 l10 -17 M57 2 l3 9 M-50 -23 l-4 8 M-42 -26 l-4 7 M-69 -49 l5 15", undefined, 1.7);
  ctx.restore();
  ctx.save();
  ctx.translate(255, 224 + cycle * cycle * 65);
  const drop = Math.min(1, cycle * 7, (1 - cycle) * 14);
  ctx.scale(drop, drop);
  draw("M0 -15 Q-13 2 -5 7 C6 14 11 2 0 -15Z", "#91463b", 2);
  ctx.restore();
  draw("M173 279 C102 280 30 293 120 306 Q173 315 255 310 M310 281 C406 280 452 299 338 307 M77 285 L40 291 M286 324 Q340 324 362 317 M146 320 l-35 -3", undefined, 2.1);
  for (let i = 0; i < 2; i++) {
    const progress = (cycle + i) / 2;
    ctx.save();
    ctx.translate(255, 293);
    ctx.scale(0.08 + progress, 0.18 + progress);
    draw("M-29 -15 C-164 -11 -143 11 -16 13 Q90 15 115 1 Q119 -10 31 -14", undefined, 3.2 - 2.5 * progress);
    ctx.restore();
  }
  ctx.restore();
}

export function dreams(p: Pen, t: number) {
  const { ctx, draw } = p;
  offset(p, 248, 576);
  ctx.save();
  ctx.translate(174, 228);
  ctx.rotate(-0.17);
  draw("M-118 -59 L-111 76 L110 73 L118 -57 M-116 -60 L-2 12 L118 -56 M-110 73 L-27 -4 M106 74 L28 -6");
  draw("M-117 -57 L-7 -148 L116 -56 M-94 -48 L-91 -77 L87 -75 L90 -41 M-103 51 l23 -21 M-104 38 l16 -16 M-105 24 l10 -11", undefined, 2.4);
  ctx.restore();
  draw("M188 185 Q173 139 216 111 M237 96 C334 31 321 141 268 109 Q230 76 331 42", undefined, 1.9);
  for (const [i, [x, y]] of [[180,124],[215,67],[273,31],[368,51],[396,126],[326,158],[114,44]].entries()) {
    ctx.save();
    ctx.translate(x, y + 7 * sin(tau * t + i));
    ctx.rotate(i * 0.21);
    const size = 0.72 + 0.3 * cos(tau * t + i);
    ctx.scale(size, size);
    draw("M0 -24 Q0 -2 18 0 Q3 3 0 22 Q-3 3 -18 1 Q-3 -2 0 -24");
    ctx.restore();
  }
  ctx.restore();
}

export function listening(p: Pen, t: number) {
  const { ctx, draw } = p;
  offset(p, 180, 398);
  draw("M-4 233 L27 39 Q145 18 234 75 Q332 21 450 44 L477 230 Q342 205 240 262 Q124 209 -4 233");
  draw("M234 75 L240 260 M-4 219 L-14 248 Q133 226 236 276 Q340 226 489 246 L474 206 M94 231 L72 302 L100 286 L119 303 L131 237");
  const lift = 9 * sin(tau * t);
  draw(`M237 247 Q158 186 17 211 L49 21 Q161 17 235 75 Q319 ${7 + lift} 421 ${18 + lift} L455 210 Q336 180 237 247`);
  draw("M68 60 Q140 55 197 94 M63 86 Q141 85 187 109 M59 115 Q99 109 142 126 M279 100 Q330 66 396 66 M280 124 Q319 98 362 97 M118 257 l-5 20", undefined, 2);
  ctx.save();
  ctx.translate(232, -28 + lift);
  ctx.rotate(0.13 * cos(tau * t));
  draw("M-6 29 Q14 -14 44 -51 Q11 -65 -7 -32 Q-18 -7 -6 17 M-3 22 Q36 14 44 -51 M1 9 L3 -17 M16 -5 l15 -7");
  ctx.restore();
  ctx.restore();
}

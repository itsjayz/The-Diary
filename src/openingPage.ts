import type { Texture } from "three";
import { forest, sea, night, daylight, heart, dreams, listening } from "./ink";
import { liveDrawing } from "./liveDrawing";
import { lettering } from "./lettering";
import { poem } from "./poem";

const art = [[forest, sea], [night, daylight], [heart, dreams], [listening]];
const starts = [[72, 259], [145, 295], [72, 94], [130]];

export function openingPage(reduced: MediaQueryList, page: number) {
  const lines = poem[page];
  const sheet = document.createElement("canvas");
  sheet.width = 800;
  sheet.height = 1000;
  const ctx = sheet.getContext("2d")!;
  const scenes = lines.map((line, i) => {
    const duration = page === 3 ? 4700 : i ? 3500 : 3800;
    const write = liveDrawing(ctx, (pen) => {
      if (page === 3) {
        const split = line.indexOf("listening");
        lettering(pen, line.slice(0, split), 142, 155, 4);
        lettering(pen, line.slice(split), 157, 226, 9);
      } else {
        lettering(pen, line, starts[page][i], i ? 542 : 124, i ? 9 : 4);
      }
    }, 0, duration);
    const draw = liveDrawing(ctx, art[page][i], i ? 0.35 : 0.46, duration, i ? 4000 : 6000);
    return { write, draw, duration, time: 0 };
  });
  const text = document.createElement("p");
  text.className = "transcript";
  text.setAttribute("aria-live", "polite");
  document.querySelector("main")!.append(text);
  let map: Texture | undefined;
  let paper: HTMLImageElement;
  let frame = 0, previous = 0, painted = -Infinity;
  let active = false, count = 0, speed = 1;
  const drawing = () => active && scenes.slice(0, count).some(s => s.time < s.duration);
  function paint(reverse?: number, lastOnly = false) {
    if (!map) return;
    ctx.clearRect(0, 0, 800, 1000);
    ctx.drawImage(paper, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    for (let i = 0; i < count; i++) {
      const s = scenes[i];
      const rewinding = reverse !== undefined && (!lastOnly || i === count - 1);
      const time = rewinding ? Math.min(s.time, s.duration) * reverse : s.time;
      s.write(time);
      s.draw(time, rewinding && s.time >= s.duration);
    }
    ctx.restore();
    map.image = sheet;
    map.needsUpdate = true;
  }
  function tick(now: number) {
    const dt = Math.min(150, now - previous);
    previous = now;
    for (const s of scenes.slice(0, count))
      s.time += dt * (s.time < s.duration ? speed : 1);
    if (now - painted >= (drawing() ? 30 : 80)) {
      paint();
      painted = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    text.textContent = active ? lines.slice(0, count).join("\n") : "";
    if (!active || document.hidden) return;
    if (reduced.matches || !count) {
      for (const s of scenes.slice(0, count)) s.time = s.duration;
      paint();
      return;
    }
    painted = -Infinity;
    previous = performance.now();
    tick(previous);
  }
  reduced.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  function leave() {
    active = false;
    cancelAnimationFrame(frame);
    text.textContent = "";
  }
  function advance() {
    if (!active || count === scenes.length) return false;
    count++;
    speed = 1;
    sync();
    return true;
  }
  async function retreat() {
    if (!count) return;
    cancelAnimationFrame(frame);
    const scene = scenes[count - 1];
    const duration = Math.min(650, scene.time * 0.4);
    if (!reduced.matches && duration > 0) {
      await new Promise<void>(resolve => {
        const start = performance.now();
        function step(now: number) {
          const t = Math.max(0, Math.min(1, (now - start) / duration));
          paint(1 - t * t * (3 - 2 * t), true);
          if (t < 1 && !reduced.matches) requestAnimationFrame(step);
          else resolve();
        }
        requestAnimationFrame(step);
      });
    }
    scene.time = 0;
    count--;
    sync();
  }
  return {
    leave, drawing, advance, retreat,
    count: () => count,
    pending: () => active && count < scenes.length,
    accelerate() {
      if (drawing()) speed = Math.min(3, speed + 1);
    },
    rewind(progress: number) {
      paint(1 - progress);
    },
    reset() {
      leave();
      count = 0;
      for (const s of scenes) s.time = 0;
      if (map) {
        map.image = paper;
        map.needsUpdate = true;
      }
    },
    show(visible: boolean, texture: Texture | null) {
      if (!visible || !texture) {
        leave();
        return;
      }
      if (active && texture === map) return;
      if (texture !== map) {
        map = texture;
        paper = map.image as HTMLImageElement;
      }
      active = true;
      sync();
    },
  };
}

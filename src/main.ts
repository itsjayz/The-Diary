import { journalEditor } from "./editor";
import { setupMusic } from "./music";
import { poem } from "./poem";
import { openingPage } from "./openingPage";
import { FlipBook } from "./vendor/flipbook/core/FlipBook";
import { materials } from "./materials";
import { bind } from "./binding";
import "./style.css";

const stage = document.querySelector<HTMLElement>("#stage")!;
const next = document.querySelector<HTMLButtonElement>("#next")!;
const prev = document.querySelector<HTMLButtonElement>("#prev")!;
const status = document.querySelector("output")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

async function start() {
  setupMusic();
  const { pages, cover } = await materials();
  const leaves = poem.map((_, i) => openingPage(reduced, i));
  const write = document.querySelector<HTMLButtonElement>("#write")!;
  const nav = document.querySelector("nav")!;
  function margins() {
    const inset = Math.round(
      Math.min(stage.clientWidth * 0.065, stage.clientHeight * 0.139),
    );
    stage.style.setProperty("--flipbook-inset", inset + "px");
  }
  margins();
  addEventListener("resize", margins);
  const book = new FlipBook(stage, {
    pages,
    view: "auto",
    pageRatio: 0.8,
    hardCover: true,
    cover: true,
    shadow: true,
    pageTurnSound: false,
    duration: 850,
    preloadRadius: 5,
  });
  stage.querySelector("canvas")!.tabIndex = -1;
  bind(book, cover);
  await book.ready;
  let busy = false;
  let target = 0;
  const single = () => book.view === "single";
  // On phones stop on the left writing page, before its blank facing page.
  const last = () => (single() ? leaves.length + 1 : (pages.length - 1) / 2);
  const position = () =>
    single() ? book.currentPage : Math.ceil(book.currentPage / 2);
  let writing = false;
  let transition = 0;
  const editor = journalEditor(stage, single, finishWriting);
  function visible() {
    const i = position();
    return !i ? [] : single() ? leaves.slice(i - 1, i) : leaves.slice(2 * i - 2, 2 * i);
  }
  function update() {
    if (writing) return;
    const i = position();
    stage.dataset.position = String(i);
    const current = visible();
    leaves.forEach((leaf, index) => {
      if (!i) leaf.reset();
      else leaf.show(current.includes(leaf),
        (index % 2 ? book.book.rightPage : book.book.leftPage).material.map);
    });
    if (current.length && !current[0].count()) current[0].advance();
    const pending = current.some(leaf => leaf.pending());
    stage.dataset.scenes = String(current.reduce((sum, leaf) => sum + leaf.count(), 0));
    write.hidden = !i;
    prev.disabled = !i;
    prev.ariaLabel = Number(stage.dataset.scenes) > 1 ? "Previous illustration" : "Previous page";
    next.disabled = i === last() && !pending;
    next.ariaLabel = !i ? "Open journal" : pending ? "Next illustration"
      : i === last() - 1 ? "Turn to writing page" : "Next page";
    status.textContent =
      i === 0
        ? matchMedia("(pointer:coarse)").matches
          ? "Tap to open"
          : "Scroll to open"
        : single()
          ? "Page " + i
          : "Pages " + (2 * i - 1) + "–" + 2 * i;
  }
  function beginWriting() {
    if (busy || !position() || writing) return;
    writing = true;
    nav.hidden = true;
    const current = visible();
    current.forEach(leaf => leaf.leave());
    editor.open();
    if (!current.length) {
      editor.reveal();
      return;
    }
    const start = performance.now();
    const duration = reduced.matches ? 0 : 720;
    function retreat(now: number) {
      const t = duration ? Math.min(1, Math.max(0, now - start) / duration) : 1;
      const eased = t * t * (3 - 2 * t);
      current.forEach(leaf => leaf.rewind(eased));
      if (t < 1) transition = requestAnimationFrame(retreat);
      else editor.reveal();
    }
    retreat(start);
  }
  function finishWriting() {
    cancelAnimationFrame(transition);
    editor.hide();
    writing = false;
    nav.hidden = false;
    if (position() === last()) {
      void turn(-1).then(() => write.focus({ preventScroll: true }));
      return;
    }
    update();
    write.focus({ preventScroll: true });
  }
  write.onclick = beginWriting;
  update();
  stage.addEventListener("layout-change", () => {
    if (busy && writing) return;
    target = position();
    update();
  });
  async function turn(step: number) {
    if (busy || (writing && step > 0)) return;
    if (step > 0) {
      if (drawing()) {
        visible().forEach(leaf => leaf.accelerate());
        return;
      }
      if (visible().some(leaf => leaf.advance())) {
        update();
        return;
      }
    }
    busy = true;
    try {
      if (writing) {
        // The editor saves on input. Keep the paper clear all the way to the cover.
        cancelAnimationFrame(transition);
        editor.hide();
        leaves.forEach(leaf => leaf.reset());
        target = 0;
      } else {
        if (step < 0) {
          const latest = visible().reverse().find(leaf => leaf.count());
          await latest?.retreat();
          if (visible().some(leaf => leaf.count())) return;
        }
        target = Math.max(0, Math.min(last(), position() + step));
      }
      while (target !== position()) {
        leaves.forEach(leaf => leaf.leave());
        if (reduced.matches)
          await book.goTo(single() ? target : Math.max(0, 2 * target - 1));
        else if (!(await (target > position() ? book.next() : book.previous())))
          break;
      }
    } finally {
      writing = false;
      nav.hidden = false;
      busy = false;
      target = position();
      update();
      if (step > 0 && position() === last()) beginWriting();
    }
  }
  prev.onclick = () => turn(-1);
  next.onclick = () => turn(1);
  addEventListener("keydown", (e) => {
    if (writing) {
      if (!busy && e.key === "Escape") finishWriting();
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key.length === 1 && e.key !== " " && !e.isComposing) {
      beginWriting();
      return;
    }
    const step = ["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)
      ? 1
      : ["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)
        ? -1
        : 0;
    if (step) {
      e.preventDefault();
      if (!e.repeat) turn(step);
    }
  });
  // Admit a page turn only if the gesture began after the ink finished.
  // Ignore momentum from a gesture that started during a page turn.
  const drawing = () => leaves.some(leaf => leaf.drawing());
  function gesture(step: number, startedBusy: boolean, startedDrawing: boolean) {
    if (startedBusy || busy) return;
    if (step > 0 && (startedDrawing || drawing())) {
      visible().forEach(leaf => leaf.accelerate());
      return;
    }
    void turn(step);
  }
  let sum = 0,
    lastWheel = -Infinity,
    wheelBusy = false,
    wheelDrawing = false,
    locked = false;
  addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      if (e.timeStamp - lastWheel > 180 || sum * e.deltaY < 0) {
        locked = false;
        sum = 0;
        wheelBusy = busy || (writing && editor.scrollingText(e.target));
        wheelDrawing = drawing();
      }
      lastWheel = e.timeStamp;
      sum +=
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (!locked && Math.abs(sum) >= 35) {
        locked = true;
        gesture(Math.sign(sum), wheelBusy, wheelDrawing);
      }
    },
    { passive: true },
  );
  let origin: Touch | undefined;
  let touchBusy = false;
  let touchDrawing = false;
  addEventListener(
    "touchstart",
    (e) => {
      origin = e.touches.length === 1 ? e.touches[0] : undefined;
      if (writing && editor.scrollingText(e.target)) origin = undefined;
      touchBusy = busy;
      touchDrawing = drawing();
    },
    { passive: true },
  );
  // At the top of a draft, reserve a downward swipe for closing. Native
  // scrolling still handles upward swipes and movement within a long entry.
  addEventListener("touchmove", (e) => {
    if (writing && origin && e.cancelable && e.touches[0].clientY > origin.clientY)
      e.preventDefault();
  }, { passive: false });
  addEventListener("touchcancel", () => {
    origin = undefined;
  });
  addEventListener("touchend", (e) => {
    if (!origin) return;
    const dx = origin.clientX - e.changedTouches[0].clientX;
    const dy = origin.clientY - e.changedTouches[0].clientY;
    origin = undefined;
    const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (Math.abs(delta) > 45)
      gesture(Math.sign(delta), touchBusy, touchDrawing);
  });

  document.querySelector("main")!.addEventListener("click", (e) => {
    if (
      e.target === e.currentTarget &&
      !busy &&
      position() === 0 &&
      e.clientY < innerHeight * 0.86
    )
      turn(1);
  });
}
start().catch((error) => {
  console.error(error);
  status.textContent = "Journal unavailable";
});

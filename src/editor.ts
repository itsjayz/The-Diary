import { CAMERA_SAFE_AREA } from "./vendor/flipbook/core/layout";

export function journalEditor(stage: HTMLElement, single: () => boolean, close: () => void) {
  const panel = document.createElement("section");
  panel.className = "entry";
  panel.hidden = true;
  panel.innerHTML = '<time></time><textarea aria-label="Journal entry" placeholder="Dear diary, today&hellip;"></textarea><footer><span role="status"></span><button type="button">Done</button></footer>';
  document.querySelector("main")!.append(panel);
  const field = panel.querySelector("textarea")!;
  const feedback = panel.querySelector("span")!;
  const key = "still.entry.v1";
  try {
    field.value = localStorage.getItem(key) ?? "";
  } catch {
    feedback.textContent = "Saving unavailable";
  }
  field.oninput = () => {
    try {
      if (field.value) localStorage.setItem(key, field.value);
      else localStorage.removeItem(key);
      feedback.textContent = field.value ? "Saved on this device" : "";
    } catch {
      feedback.textContent = "Could not save on this device";
    }
  };
  function layout() {
    if (panel.hidden) return;
    const box = stage.getBoundingClientRect();
    const inset = parseFloat(stage.style.getPropertyValue("--flipbook-inset"));
    const w = Math.min((box.width - inset * 2) / (single() ? 1 : 2),
      (box.height - inset * 2) * 0.8) / CAMERA_SAFE_AREA;
    const center = box.width / 2 - (single() ? 0 : w / 2);
    const top = box.top + box.height / 2 - w * 0.5;
    const height = Math.min(w, (visualViewport?.height ?? innerHeight) - top - 10);
    Object.assign(panel.style, {
      left: (center - w * 0.36) + "px", top: top + "px",
      width: w * 0.72 + "px", height: Math.max(100, height) + "px",
      fontSize: Math.max(16, w * 0.043) + "px",
    });
  }
  stage.addEventListener("layout-change", layout);
  window.visualViewport?.addEventListener("resize", layout);
  panel.querySelector("button")!.onclick = close;
  return {
    scrollingText: (target: EventTarget | null) => target === field && field.scrollTop > 0,
    open() {
      panel.hidden = false;
      panel.style.opacity = "0";
      panel.querySelector("time")!.textContent = new Date().toLocaleDateString(undefined,
        { month: "long", day: "numeric", year: "numeric" });
      layout();
      field.focus({ preventScroll: true });
    },
    reveal() { panel.style.opacity = "1"; },
    hide() {
      field.blur();
      panel.hidden = true;
    },
  };
}

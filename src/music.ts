export function setupMusic() {
  const button = document.querySelector<HTMLButtonElement>("#music")!;
  const notice = document.querySelector<HTMLElement>("#music-notice")!;
  const audio = new Audio();
  audio.loop = true;
  audio.preload = "none";
  audio.volume = 0.32;
  const source = import.meta.env.BASE_URL + "still-morning.wav";
  function sync() {
    button.setAttribute("aria-pressed", String(!audio.paused));
    button.title = audio.paused ? "Play background music" : "Pause background music";
  }
  audio.addEventListener("play", sync);
  audio.addEventListener("pause", sync);
  button.onclick = async () => {
    notice.textContent = "";
    document.querySelector<HTMLTextAreaElement>(".entry:not([hidden]) textarea")
      ?.focus({ preventScroll: true });
    if (!audio.paused) {
      audio.pause();
      sync();
      return;
    }
    if (!audio.src) audio.src = source;
    try {
      await audio.play();
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      audio.pause();
      sync();
      notice.textContent = "Music unavailable";
    }
  };
  sync();
}

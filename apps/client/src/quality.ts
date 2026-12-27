// Change the backing buffer, not the CSS size or the 20 Hz game simulation.
const presets = [
  { width: 640, height: 380, density: 0.24, fps: 30 },
  { width: 880, height: 540, density: 0.35, fps: 30 },
  { width: 1366, height: 800, density: 0.68, fps: 60 },
  { width: 1920, height: 1080, density: 1, fps: 60 },
] as const;
export function quality(
  resize: (width: number, height: number, density: number) => void,
) {
  const select = document.getElementById("quality") as HTMLSelectElement;
  const initial = () =>
    matchMedia("(pointer:coarse)").matches || navigator.hardwareConcurrency <= 4
      ? 2
      : 3;
  try {
    const saved = localStorage.getItem("ef-quality");
    if (saved && Array.from(select.options).some((o) => o.value === saved))
      select.value = saved;
  } catch {
    /* Storage is optional in private windows. */
  }
  let level = initial(),
    last = 0,
    total = 0,
    frames = 0,
    good = 0,
    cooldown = 0;
  function fit() {
    const p = presets[level]!;
    const scale = Math.min(
      devicePixelRatio || 1,
      p.width / Math.max(innerWidth, innerHeight),
      p.height / Math.min(innerWidth, innerHeight),
    );
    resize(
      Math.max(1, Math.round(innerWidth * scale)),
      Math.max(1, Math.round(innerHeight * scale)),
      p.density,
    );
    last = frames = total = good = 0;
    cooldown = performance.now() + 1800;
  }
  function reset() {
    level = select.value === "auto" ? initial() : Number(select.value) + 1;
    fit();
  }
  reset();
  select.onchange = () => {
    reset();
    try {
      localStorage.setItem("ef-quality", select.value);
    } catch {
      /* optional */
    }
  };
  window.addEventListener("resize", fit);
  document.addEventListener("visibilitychange", () => {
    last = frames = total = good = 0;
  });
  return (time: number, playing: boolean) => {
    const preset = presets[level]!;
    const dt = time - last;
    if (dt < 1000 / (playing ? preset.fps : 24) - 1) return false;
    if (
      select.value === "auto" &&
      playing &&
      last &&
      time > cooldown &&
      !document.hidden
    ) {
      total += Math.min(dt, 500);
      frames++;
      if (total >= 1600) {
        const avg = total / frames;
        good = avg < (level <= 1 ? 34 : 19) ? good + 1 : 0;
        if (avg > 38 && level > 0) {
          level = Math.max(0, level - (avg > 80 ? 2 : 1));
          fit();
        } else if (good >= 5 && level < 3) {
          level++;
          fit();
          cooldown = time + 6000;
        }
        frames = total = 0;
      }
    }
    last = time;
    return true;
  };
}

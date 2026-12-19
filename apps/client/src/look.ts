import type { Aim } from "@elemental-forge/shared";
export const look: Aim = { yaw: 0, pitch: -0.071, assist: false };
export function rotate(x: number, y: number) {
  const a = look.yaw + x;
  look.yaw = Math.atan2(Math.sin(a), Math.cos(a));
  look.pitch = Math.max(-1.33, Math.min(1.25, look.pitch - y));
}
export function walking(x: number, z: number) {
  const c = Math.cos(look.yaw),
    s = Math.sin(look.yaw),
    d = Math.max(1, Math.hypot(x, z));
  const bound = (n: number) => Math.max(-1, Math.min(1, n / d));
  return [bound(x * c - z * s), bound(x * s + z * c)] as const;
}
export const sight = { zoom: false };
export function bindView(
  canvas: HTMLCanvasElement,
  active: () => boolean,
  shoot: (down: boolean) => void,
) {
  let finger: number | undefined,
    x = 0,
    y = 0,
    lockTime = -Infinity;
  function release() {
    finger = undefined;
    sight.zoom = false;
    shoot(false);
  }
  canvas.oncontextmenu = (e) => {
    if (active()) e.preventDefault();
  };
  // Mouse events report every change, including the second button in a chord.
  canvas.onmousedown = (e) => {
    if (!active() || (e.button !== 0 && e.button !== 2)) return;
    e.preventDefault();
    if (e.button === 0) shoot(true);
    else sight.zoom = true;
    lockTime = performance.now();
    if (!document.pointerLockElement) {
      try {
        canvas.requestPointerLock?.()?.catch(() => {});
      } catch {
        /* Drag to look on restricted browsers. */
      }
    }
  };
  window.addEventListener("mouseup", (e) => {
    lockTime = performance.now();
    if (e.button === 0) shoot(false);
    if (e.button === 2) sight.zoom = false;
  });
  document.addEventListener("mousemove", (e) => {
    if (!active()) return;
    const locked = document.pointerLockElement === canvas;
    if (!locked && (!(e.buttons & 3) || e.target !== canvas)) return;
    if (
      locked &&
      Math.hypot(e.movementX, e.movementY) > 90 &&
      (performance.now() - lockTime < 85 ||
        (e.movementX === -e.clientX && e.movementY === -e.clientY))
    )
      return;
    const k = sight.zoom ? 0.00145 : 0.0026;
    rotate(e.movementX * k, e.movementY * k);
  });
  canvas.onpointerdown = (e) => {
    if (!active() || e.pointerType === "mouse") return;
    e.preventDefault();
    finger = e.pointerId;
    x = e.clientX;
    y = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (e.pointerId !== finger || !active()) return;
    rotate((e.clientX - x) * 0.006, (e.clientY - y) * 0.006);
    x = e.clientX;
    y = e.clientY;
  };
  canvas.onlostpointercapture = (e) => {
    if (e.pointerId === finger) finger = undefined;
  };
  canvas.onpointercancel = release;
  document.addEventListener("pointerlockchange", () => {
    if (!document.pointerLockElement) release();
    else lockTime = performance.now();
  });
  window.addEventListener("blur", release);
}
export function unlock() {
  sight.zoom = false;
  if (document.pointerLockElement) document.exitPointerLock();
}

import type { Aim } from "@elemental-forge/shared";
export const look: Aim = { yaw: 0, pitch: -0.095, assist: false };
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
export function bindView(
  canvas: HTMLCanvasElement,
  active: () => boolean,
  shoot: (down: boolean) => void,
) {
  let drag: number | undefined,
    x = 0,
    y = 0;
  let lockTime = -Infinity;
  const release = () => {
    drag = undefined;
    shoot(false);
  };
  canvas.onpointerdown = (e) => {
    if (!active() || e.button !== 0) return;
    drag = e.pointerId;
    x = e.clientX;
    y = e.clientY;
    if (e.pointerType !== "mouse") canvas.setPointerCapture(e.pointerId);
    if (e.pointerType === "mouse") {
      shoot(true);
      lockTime = performance.now();
      if (!document.pointerLockElement) {
        try {
          canvas.requestPointerLock?.()?.catch(() => {});
        } catch {
          /* retain drag mode */
        }
      }
    }
  };
  document.addEventListener("mousemove", (e) => {
    if (!active() || document.pointerLockElement !== canvas) return;
    // Browsers may synthesize a large mouse delta while recentering the cursor.
    if (
      Math.hypot(e.movementX, e.movementY) > 90 &&
      (performance.now() - lockTime < 85 ||
        (e.movementX === -e.clientX && e.movementY === -e.clientY))
    )
      return;
    rotate(e.movementX * 0.0026, e.movementY * 0.0026);
  });
  canvas.onpointermove = (e) => {
    if (!active() || e.pointerId !== drag || document.pointerLockElement)
      return;
    const factor = e.pointerType === "mouse" ? 0.004 : 0.006;
    rotate((e.clientX - x) * factor, (e.clientY - y) * factor);
    x = e.clientX;
    y = e.clientY;
  };
  window.addEventListener("pointerup", (e) => {
    if (e.pointerId === drag) release();
  });
  canvas.onpointercancel = release;
  window.addEventListener("mouseup", () => {
    lockTime = performance.now();
    shoot(false);
  });
  document.addEventListener("pointerlockchange", () => {
    if (!document.pointerLockElement) release();
    else lockTime = performance.now();
  });
  window.addEventListener("blur", release);
}
export function unlock() {
  if (document.pointerLockElement) document.exitPointerLock();
}

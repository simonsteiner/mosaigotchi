// The accelerometer of the simulator: reads a shake from the phone's motion
// sensor. A desktop has none, so webHal.ts adds a key and a button.

/** Change in acceleration between two readings that counts as a shake. */
const SHAKE_DELTA = 12; // m/s2
/** A shake stays "on" this long after the last hard jolt. */
const SHAKE_HOLD_MS = 300;

export interface Motion {
  /** Asks for the sensor; false when it is missing or the owner said no. */
  enable(): Promise<boolean>;
  on(): boolean;
  shaking(): boolean;
  dispose(): void;
}

/** iOS puts the sensor behind a permission prompt of its own. */
interface MotionPermission {
  requestPermission?: () => Promise<"granted" | "denied">;
}

export function createMotion(): Motion {
  let listening = false;
  let lastJolt = -Infinity;
  let px = 0;
  let py = 0;
  let pz = 0;
  let primed = false;

  function onMotion(e: DeviceMotionEvent): void {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x === null || a.y === null || a.z === null) return;
    // The first reading has nothing to be compared with.
    if (primed) {
      const delta = Math.hypot(a.x - px, a.y - py, a.z - pz);
      if (delta > SHAKE_DELTA) lastJolt = performance.now();
    }
    primed = true;
    px = a.x;
    py = a.y;
    pz = a.z;
  }

  async function enable(): Promise<boolean> {
    if (listening) return true;
    if (typeof DeviceMotionEvent === "undefined") return false;
    const gate = DeviceMotionEvent as unknown as MotionPermission;
    if (typeof gate.requestPermission === "function") {
      try {
        if ((await gate.requestPermission()) !== "granted") return false;
      } catch {
        // Thrown when not called from a tap; the owner can try again.
        return false;
      }
    }
    window.addEventListener("devicemotion", onMotion);
    listening = true;
    return true;
  }

  return {
    enable,
    on: () => listening,
    shaking: () => performance.now() - lastJolt < SHAKE_HOLD_MS,
    dispose() {
      window.removeEventListener("devicemotion", onMotion);
      listening = false;
    },
  };
}

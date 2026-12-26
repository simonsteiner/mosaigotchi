// The motion sensor's ask against stand-ins for the browser: iOS puts the
// sensor behind a prompt that can reject, and enable() has to answer false
// then instead of rejecting.

import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { createMotion } from "./motion.ts";

type Listener = (e: unknown) => void;

/** Stands in for `window` and `DeviceMotionEvent`; returns the listeners. */
function browser(gate?: () => Promise<string>): Map<string, Listener> {
  const listeners = new Map<string, Listener>();
  Object.assign(globalThis, {
    window: {
      addEventListener: (type: string, fn: Listener) => listeners.set(type, fn),
      removeEventListener: (type: string) => listeners.delete(type),
    },
    DeviceMotionEvent: gate ? { requestPermission: gate } : {},
  });
  return listeners;
}

afterEach(() => {
  const scope = globalThis as Record<string, unknown>;
  delete scope.window;
  delete scope.DeviceMotionEvent;
});

test("a browser with no motion events has no sensor", async () => {
  const motion = createMotion();
  assert.equal(await motion.enable(), false);
  assert.equal(motion.on(), false);
});

test("a prompt that rejects or says no is a no, not a rejection", async () => {
  for (const gate of [
    () => Promise.reject(new Error("not from a tap")),
    async () => "denied",
  ]) {
    const listeners = browser(gate);
    const motion = createMotion();
    assert.equal(await motion.enable(), false);
    assert.equal(motion.on(), false);
    assert.equal(listeners.size, 0);
  }
});

test("a sensor that is granted, or needs no asking, listens for jolts", async () => {
  for (const gate of [async () => "granted", undefined]) {
    const listeners = browser(gate);
    const motion = createMotion();
    assert.equal(await motion.enable(), true);
    assert.equal(motion.on(), true);

    const jolt = listeners.get("devicemotion")!;
    const at = (x: number) => ({
      accelerationIncludingGravity: { x, y: 0, z: 9.8 },
    });
    jolt(at(0));
    assert.equal(motion.shaking(), false);
    jolt(at(20));
    assert.equal(motion.shaking(), true);

    motion.dispose();
    assert.equal(motion.on(), false);
    assert.equal(listeners.size, 0);
  }
});

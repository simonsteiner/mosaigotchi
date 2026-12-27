// The line under the voices says what keeps the owner from hearing one.

import assert from "node:assert/strict";
import { test } from "node:test";

import { voiceStatus } from "./voiceForm.ts";

test("the nearest obstacle is the one that is named", () => {
  const ready = { muted: false, voice: "speech", speech: "ready" } as const;
  assert.match(voiceStatus(ready), /this device/);
  assert.match(voiceStatus({ ...ready, speech: "loading" }), /Getting/);
  assert.match(voiceStatus({ ...ready, speech: "failed" }), /try again/);
  // Before the first touch, and for as long as the browser saves data.
  assert.match(voiceStatus({ ...ready, speech: "idle" }), /to fetch/);
  assert.match(voiceStatus({ ...ready, voice: "babble" }), /lab/);
  assert.match(voiceStatus({ ...ready, voice: "off" }), /switched off/);
  const muted = { muted: true, voice: "off", speech: "failed" } as const;
  assert.match(voiceStatus(muted), /sound is off/);
});

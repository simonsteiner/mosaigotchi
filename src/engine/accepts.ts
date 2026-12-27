// Which touches and sensors the pet takes right now. The state machine
// swallows the rest without a sound (a scripted scene plays to its end, a
// dead screen takes nothing), so the page asks here and shows a control
// that would do nothing as resting. A touch that only leads on is in the
// state's script (`on`); the other rules are in modes.ts and petFsm.ts, and
// accepts.test.ts holds this file to the engine, state by state.
// It goes by the state, and by the one thing inside a state that decides
// (the snacks in the air while feeding).

import { SCRIPTS } from "./dialogue.ts";
import { NO_SHAKE } from "./petFsm.ts";
import { PetState, type PetModel } from "./types.ts";

const S = PetState;

export interface Accepts {
  /** A tap on the screen, or Select. */
  readonly tap: boolean;
  /** A swipe across the screen, or Previous and Next. */
  readonly swipe: boolean;
  /** A rub on the pet's head, or Pat. */
  readonly rub: boolean;
  /** Shaking the device. */
  readonly shake: boolean;
  /** Blowing at the microphone. */
  readonly blow: boolean;
}

function touches(m: PetModel): Pick<Accepts, "tap" | "swipe" | "rub"> {
  const none = { tap: false, swipe: false, rub: false };
  // These three return before step() reads any input.
  if (m.state === S.Boot || m.state === S.Adopt || m.state === S.Dead) {
    return none;
  }
  const script = SCRIPTS[m.state];
  if (script.choice) return { tap: true, swipe: true, rub: false };
  // A script that names its touches takes those and no other.
  const on = script.on;
  if (on) return { tap: !!on.tap, swipe: !!on.swipe, rub: !!on.rub };
  // The states with a rule of their own in modes.ts.
  switch (m.state) {
    case S.Idle:
    case S.BatteryLow:
      return { tap: true, swipe: true, rub: true };
    case S.Menu:
      return { tap: true, swipe: true, rub: false };
    case S.Boop:
    case S.PatEnd:
    case S.Pat:
      return { tap: false, swipe: false, rub: true };
    case S.Feed:
      // Three snacks in the air is a full plate: a fourth tap throws none.
      return { tap: m.snacks.includes(-1), swipe: false, rub: false };
    default:
      return none;
  }
}

export function acceptsOf(m: PetModel): Accepts {
  return {
    ...touches(m),
    // A shake starts in most scenes, and holding it keeps one going.
    shake: m.state === S.Shake || !NO_SHAKE.has(m.state),
    blow: m.state === S.SoupBlow,
  };
}

// Which touches and sensors the pet takes right now. The state machine
// swallows the rest without a sound (a scripted scene plays to its end, a
// dead screen takes nothing), so the page asks here and shows a control
// that would do nothing as resting. The rules themselves are in modes.ts
// and petFsm.ts; accepts.test.ts holds this table to them, state by state.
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
  if (SCRIPTS[m.state].choice) return { tap: true, swipe: true, rub: false };
  switch (m.state) {
    case S.Idle:
    case S.BatteryLow:
      return { tap: true, swipe: true, rub: true };
    case S.Menu:
      return { tap: true, swipe: true, rub: false };
    case S.Boop:
    case S.PatEnd:
    case S.Pat:
    case S.PatAsk:
      return { tap: false, swipe: false, rub: true };
    case S.Feed:
      // Three snacks in the air is a full plate: a fourth tap throws none.
      return { tap: m.snacks.includes(-1), swipe: false, rub: false };
    case S.Style:
    case S.Hiccup:
    case S.Chore:
      return { tap: true, swipe: false, rub: false };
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

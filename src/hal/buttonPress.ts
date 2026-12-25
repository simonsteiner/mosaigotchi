// How a held button (Pat, Shake, Blow) reads its key and its bare click.
// The pointer presses and lets go as its events come; what needs a rule is
// the keyboard, whose key also clicks, and a click that has neither.
// No DOM: the event comes in as the few fields the rule reads.

/** What the press rule reads off an event on a held button. */
export interface ButtonEvent {
  type: string;
  key?: string;
  repeat?: boolean;
  detail?: number;
}

/**
 * The rules of a held button (Pat, Shake, Blow) for the key and the bare
 * click; the pointer presses and lets go as its events come. read() says
 * how the hold changes: true is a press, false a release.
 * - Space or Enter holds it from keydown to keyup, and the key's repeats
 *   do not start it over.
 * - A click with no pointer and no key (assistive technology) has a
 *   `detail` of 0 and is one short press.
 * - A key's own click (Enter's repeats, Space's release) has a `detail`
 *   of 0 too, and belongs to the key press under way: no second press.
 * - Losing the focus lets go.
 */
export function createButtonPress() {
  /** A key press is under way: the click it may end in is that press. */
  let keyed = false;
  return {
    read(e: ButtonEvent): boolean[] {
      const key = e.key === " " || e.key === "Enter";
      switch (e.type) {
        case "keydown":
          if (!key || e.repeat) return [];
          keyed = true;
          return [true];
        case "keyup":
          return key ? [false] : [];
        case "click":
          return e.detail !== 0 || keyed ? [] : [true, false];
        case "blur":
          keyed = false;
          return [false];
        default:
          return [];
      }
    },
    /**
     * The key press is over. Called a task after its keyup: a browser
     * that clicks on the key's release does so before that.
     */
    settle(): void {
      keyed = false;
    },
  };
}

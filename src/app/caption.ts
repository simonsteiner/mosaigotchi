// What the screen says right now, as one line of text for the page's live
// region: the caption or the card, and what a sighted player reads off the
// picture besides, which is the menu item under the cursor and the two
// answers of a choice with the one that is picked. A dead screen shows
// nothing: there it is what wakes the device.

import { MENU } from "../engine/activities/index.ts";
import { SCRIPTS } from "../engine/dialogue.ts";
import { PetState, type PetModel } from "../engine/types.ts";

/**
 * What the page says about a dead screen, which has no caption of its
 * own: the hands strip shows it (in a low window beside the device, a
 * copy on the mat or at the lab's foot does), the live region speaks it.
 */
export const DEAD_LINE =
  "The battery is empty. Plug in the cable to wake the device.";

export function captionOf(m: PetModel): string {
  if (m.state === PetState.Dead) return DEAD_LINE;
  if (m.state === PetState.Menu) {
    const item = MENU[m.menu];
    if (!item) return "Menu";
    return `Menu: ${item.label}, ${m.menu + 1} of ${MENU.length}`;
  }
  const st = m.stage;
  const said = st.big
    ? st.big.replace("|", ". ")
    : [st.caption, st.sub].filter(Boolean).join(". ");
  const choice = SCRIPTS[m.state].choice;
  if (!choice) return said;
  const picked = m.cursor === 0 ? choice.yes : choice.no;
  const answers = `${choice.yes} or ${choice.no}: ${picked} is picked`;
  return said ? `${said} ${answers}` : answers;
}

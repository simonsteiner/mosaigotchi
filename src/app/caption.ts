// What the screen says right now, as one line of text for the page's live
// region: the caption or the card, and what a sighted player reads off the
// picture besides, which is the menu item under the cursor and the two
// answers of a choice with the one that is picked.

import { MENU, SCRIPTS } from "../engine/dialogue.ts";
import { PetState, type PetModel } from "../engine/types.ts";

export function captionOf(m: PetModel): string {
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

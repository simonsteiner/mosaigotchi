// The scripts of every activity with a folder, for dialogue.ts to merge
// into SCRIPTS. This file names only the folders' lines, which are plain
// data: the table of activities (index.ts) pulls in their rules and their
// drawing, and those need SCRIPTS to be whole before they load.
// index.test.ts fails with the activity's entry until its lines are here.

import { SOUP_SCRIPTS } from "./soup/lines.ts";

export const ACTIVITY_SCRIPTS = {
  ...SOUP_SCRIPTS,
} as const;

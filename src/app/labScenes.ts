// The scene buttons of the lab, in their groups. The core's scenes are
// listed here; an activity brings its own button (`lab` in its row of the
// table), and its entry state in a list says where that button stands. An
// activity no list names goes last in the group of who starts it.

import { ACTIVITIES, placed } from "../engine/activities/index.ts";
import { PetState, type PetStateId } from "../engine/types.ts";

export interface LabScene {
  readonly label: string;
  readonly state: PetStateId;
}

export interface LabGroup {
  readonly label: string;
  readonly scenes: readonly LabScene[];
}

const S = PetState;

const PET_STARTS: readonly (LabScene | PetStateId)[] = [
  { label: "Overthinks", state: S.Overthink },
  { label: "Hiccups", state: S.Hiccup },
  { label: "Washed a mug", state: S.Chore },
  { label: "Hot take", state: S.HotTake },
  { label: "Scrolling", state: S.Scroll },
  { label: "Deployed", state: S.Deploy },
  { label: "Brings a gift", state: S.Gift },
  { label: "Tells a joke", state: S.JokeTell },
  S.SoupIntro,
  { label: "Visit", state: S.Visit },
];

const YOU_START: readonly (LabScene | PetStateId)[] = [
  { label: "Feed", state: S.Feed },
  { label: "Pats", state: S.Pat },
  { label: "Shake", state: S.Shake },
  { label: "Needs space", state: S.SpaceAsk },
];

const DEVICE: readonly LabScene[] = [
  { label: "Battery low", state: S.BatteryLow },
  { label: "Boot", state: S.Boot },
];

export function labGroups(all = ACTIVITIES): LabGroup[] {
  const named = [...PET_STARTS, ...YOU_START];
  const scenes = (
    core: readonly (LabScene | PetStateId)[],
    gags: boolean,
  ): LabScene[] =>
    placed(
      core,
      (a) => (a.lab ? { label: a.lab, state: a.entry } : undefined),
      (a) => !named.includes(a.entry) && !!a.gag === gags,
      all,
    );
  return [
    { label: "The pet starts these", scenes: scenes(PET_STARTS, true) },
    { label: "You start these", scenes: scenes(YOU_START, false) },
    { label: "The device", scenes: DEVICE },
  ];
}

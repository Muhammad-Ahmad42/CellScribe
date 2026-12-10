import type { RailEntry } from "@/components/layout/rail";
import {
  activityGlyph,
  arrowLeftRightGlyph,
  bookOpenGlyph,
  fileTextGlyph,
  type Glyph,
  houseGlyph,
  layoutGridGlyph,
  listGlyph,
  mailGlyph,
  mapPinGlyph,
  messageSquareGlyph,
  slidersHorizontalGlyph,
  squareCheckGlyph,
  usersGlyph,
} from "@/components/ui/icons";

export type Area = readonly [id: string, icon: Glyph];

const HOME: Area = ["home", houseGlyph];
const ANALYSES: Area = ["analyses", activityGlyph];
const APPROVALS: Area = ["approvals", squareCheckGlyph];
const EMAIL: Area = ["email", mailGlyph];
const REPORTS: Area = ["reports", fileTextGlyph];

export const SETTINGS: Area = ["settings", slidersHorizontalGlyph];

export const DESKTOP_GROUPS: readonly (readonly Area[])[] = [
  [HOME, ["worklist", listGlyph], ["health", layoutGridGlyph]],
  [ANALYSES, APPROVALS, EMAIL, REPORTS, ["changes", arrowLeftRightGlyph]],
  [
    ["ask", messageSquareGlyph],
    ["knowledge", bookOpenGlyph],
  ],
  [
    ["visits", mapPinGlyph],
    ["manager", usersGlyph],
  ],
];

export const MVP_AREAS: readonly Area[] = [
  HOME,
  ANALYSES,
  APPROVALS,
  EMAIL,
  REPORTS,
];

export const PHONE_AREAS: readonly Area[] = [HOME, APPROVALS, REPORTS];

export function railEntry(
  [id, icon]: Area,
  word: (key: string) => string,
): RailEntry {
  const current = id === "approvals";
  return {
    id,
    icon,
    label: word(id),
    href: `#${id}`,
    current,
    count: current ? word("count") : undefined,
    countLabel: current ? word("countLabel") : undefined,
  };
}
// The areas the Navigation board's rails, sheet and bottom bar draw, in order, with Approvals current and counted.

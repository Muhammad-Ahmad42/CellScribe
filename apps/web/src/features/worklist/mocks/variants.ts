import { EPISODE_VARIANTS } from "./episode-variants";
import { FILTERS_VARIANTS } from "./filters-variants";
import { ISSUE_PREVIEW_VARIANTS } from "./issue-preview-variants";
import { WORKLIST_PAGE_VARIANTS } from "./worklist-page-variants";

const VARIANTS = [
  ...EPISODE_VARIANTS,
  ...WORKLIST_PAGE_VARIANTS,
  ...FILTERS_VARIANTS,
  ...ISSUE_PREVIEW_VARIANTS,
  "noteForOthers",
  "noteApproved",
  "noteRejected",
  "noteExpired",
  "noteFigureHeld",
  "noteFallback",
  "noteEdited",
  "issueMinor",
  "issueOnItsOwn",
  "issueSuperseded",
  "issueNotFound",
  "noteFails",
  "trendFails",
  "noteSaveConflict",
  "noteSaveRefused",
  "noteDecided",
  "noteChanged",
  "noteDecisionGone",
  "noteDecisionInvalid",
  "noteDecisionForbidden",
  "noteDecisionRateLimited",
  "noteDecisionTimeout",
  "tickFails",
  "labelFails",
  "episodesFails",
  "issuesFails",
  "signatureIssuesFail",
  "signaturesNoPower",
  "notesFails",
  "notesReviewed",
  "factBaseline",
  "factCount",
  "factAggregate",
  "factAlarm",
  "factChange",
  "factApproximate",
  "factMissingValue",
  "factReplaced",
  "factFileRemoved",
  "factRowsRemoved",
  "factGone",
  "factNotFound",
  "factMoreFails",
  "causeListFails",
  "causesWider",
  "causeLabelledByOther",
  "issueOneCause",
  "labelConflict",
  "labelForbidden",
  "labelRateLimited",
] as const;

export type WorklistVariant = (typeof VARIANTS)[number];

export const WORKLIST_VARIANTS: readonly string[] = VARIANTS;

export function worklistVariant(chosen: string | null): WorklistVariant | null {
  return VARIANTS.find((name) => name === chosen) ?? null;
}
// The worklist fixture variants the scenario switcher lists (D4 §8, O7 §8, E6 §8): note states, issue forms, part and write failures.

import { COMPLIANCE_VARIANTS } from "./compliance-variants";
import { PREVIEW_VARIANTS } from "./report-preview.fixtures";
import { RECIPIENT_LIST_VARIANTS } from "./recipient-list-variants";
import { SCHEDULES_VARIANTS } from "./schedules-variants";

export const REPORTS_VARIANT_NAMES = [
  "built",
  "heldForApproval",
  "generating",
  "sendFailed",
  "dataChanged",
  "downloadFails",
  "exportRateLimited",
  "exportNotFound",
  "exportTooLarge",
  "createdHeld",
  "unknownCells",
  "noAnalysedDay",
  "listNotUsable",
  "listsV1",
] as const;

export type ReportsVariant = (typeof REPORTS_VARIANT_NAMES)[number];

export const REPORTS_VARIANTS: readonly string[] = [
  ...REPORTS_VARIANT_NAMES,
  ...PREVIEW_VARIANTS,
  ...RECIPIENT_LIST_VARIANTS,
  ...SCHEDULES_VARIANTS,
  ...COMPLIANCE_VARIANTS,
];
// The reports variants the scenario switcher lists (D1 §8, E6 §8): each sending state of the report, and a download that times out.

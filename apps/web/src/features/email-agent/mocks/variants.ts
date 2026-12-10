import { AGENT_SETTINGS_VARIANTS } from "./agent-settings-variants";
import { COMPLAINT_VARIANTS } from "./complaints-variants";
import { JOBS_VARIANTS } from "./jobs-variants";
import { OVERVIEW_VARIANTS } from "./overview-variants";
import { QUARANTINE_VARIANTS } from "./quarantine-variants";
import type { ReplyFixture } from "./replies.fixtures";
import { RUN_VARIANTS } from "./run-variants";
import { SENT_VARIANTS } from "./sent-problems";

export const VARIANT_FIXTURES: Readonly<Record<string, ReplyFixture>> = {
  regulatorDeskSent: "regulatorDeskSent",
  replySending: "sending",
  replySendFailed: "sendFailed",
  replyRejected: "rejected",
  replyExpired: "expired",
  replyFigureHeld: "figureHeld",
  replyFallback: "fallback",
  replyEdited: "edited",
  replyUnsafeHtml: "unsafeHtml",
  complaintRiverside: "complaintRiverside",
  complaintRiversideForYou: "complaintRiversideForYou",
  complaintUnassigned: "complaintUnassigned",
  analysisHeld: "analysisHeld",
};

export const EMAIL_AGENT_VARIANTS: readonly string[] = [
  ...Object.keys(VARIANT_FIXTURES),
  "decisionAlreadyDecided",
  "decisionGone",
  "decisionForbidden",
  "decisionRateLimited",
  "decisionTimeout",
  "contentChanged",
  "replyInvalid",
  ...JOBS_VARIANTS,
  ...OVERVIEW_VARIANTS,
  ...RUN_VARIANTS,
  ...SENT_VARIANTS,
  ...QUARANTINE_VARIANTS,
  ...COMPLAINT_VARIANTS,
  ...AGENT_SETTINGS_VARIANTS,
];
// The email agent fixture variants the scenario switcher lists (F5 §8): each reply state, and each failed decision or edit.

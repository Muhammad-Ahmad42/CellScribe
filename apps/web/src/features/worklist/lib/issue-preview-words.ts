import * as z from "@/lib/zod";

import { triageMenuSchema } from "./worklist-page-words";
import { type PartWords, wordsOf } from "./worklist-words";

export const issuePreviewSchema = z.object({
  menu: triageMenuSchema,
  ...wordsOf([
    "label",
    "close",
    "line",
    "normal",
    "figureName",
    "likelyCause",
    "impact",
    "forLead",
    "againstLead",
    "againstNone",
    "open",
    "openName",
    "assignName",
    "announce",
    "notEnoughLine",
    "error",
    "notFoundTitle",
    "notFoundLine",
    "forbiddenTitle",
    "superseded",
    "partialLead",
    "partialLine",
    "staleLead",
    "staleLine",
    "assigned",
    "unassigned",
    "assignFailed",
    "openFailed",
  ]).shape,
});

export type IssuePreviewOwnWords = z.infer<typeof issuePreviewSchema>;
export type IssuePreviewWords = PartWords<IssuePreviewOwnWords>;
// The Zod shape of O16's own words (O16 §4, §7, §8): the preview's facts, evidence, actions, states and its Assign menu.

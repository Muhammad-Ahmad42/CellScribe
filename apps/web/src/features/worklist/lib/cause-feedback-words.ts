import * as z from "@/lib/zod";

import { wordsOf } from "./worklist-words";

export const causeFeedbackSchema = z.object({
  ...wordsOf([
    "close",
    "cancel",
    "openFailed",
    "line",
    "causeLabel",
    "suggested",
    "help",
    "causeName",
    "confidence",
    "confidenceName",
  ]).shape,
  check: wordsOf(["title", "accept", "another"]),
  reject: wordsOf([
    "title",
    "submit",
    "legend",
    "another",
    "anotherName",
    "anotherPlaceholder",
    "notSure",
    "note",
    "optional",
    "placeholder",
    "listFailed",
    "listRetry",
    "listLoading",
  ]),
  verdict: wordsOf([
    "youAccepted",
    "youRejected",
    "youNotSure",
    "otherAccepted",
    "otherRejected",
    "otherNotSure",
    "again",
  ]),
  errors: wordsOf(["choice", "other", "note"]),
  banners: wordsOf([
    "failed",
    "kept",
    "forbidden",
    "needsRoles",
    "rolesJoin",
    "superseded",
    "supersededLine",
    "rateLimited",
  ]),
  states: wordsOf(["error", "notFound", "loading", "saving"]),
  toasts: wordsOf(["accepted", "saved"]),
});

export type CauseFeedbackWords = z.infer<typeof causeFeedbackSchema>;
// O8's words (O8 §4, §8, §12) checked by Zod: both forms, the verdict lines, the validation, the banners and the toasts.

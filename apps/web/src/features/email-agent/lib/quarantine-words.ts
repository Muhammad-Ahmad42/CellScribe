import {
  holdReasonValues,
  quarantineAttachmentVerdictValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const names = <K extends string>(keys: readonly K[]) =>
  z.record(z.enum(keys as [K, ...K[]]), text);

const plural = group(["one", "other"]);

const quarantineSchema = z.object({
  ...group([
    "title",
    "line",
    "settings",
    "heading",
    "headingBare",
    "hint",
    "error",
    "noSubject",
    "shownAs",
  ]).shape,
  listAnnounce: plural,
  card: z.object({
    ...group([
      "why",
      "review",
      "reviewName",
      "linkName",
      "more",
      "tail",
      "tailFiles",
    ]).shape,
    attachments: plural,
  }),
  foot: group(["more", "moreFailed", "retry"]),
  reasons: names(holdReasonValues),
  sentences: names(holdReasonValues),
  checks: z.object({
    ...group([
      "allowlist",
      "authentication",
      "noAttachments",
      "limits",
      "authNotChecked",
      "notScanned",
      "limitsNotChecked",
      "allowlistNotChecked",
      "authLine",
    ]).shape,
    attachments: plural,
  }),
  heldAt: group(["gate", "sorting"]),
  banners: group(["authLead", "auth", "infectedLead", "infected"]),
  panel: group([
    "title",
    "close",
    "emptyTitle",
    "emptyLine",
    "checks",
    "attachments",
    "message",
    "messageNote",
    "hidden",
    "allowedSince",
    "error",
    "notHeldTitle",
    "notHeldLine",
    "openRun",
    "notFoundTitle",
    "notFoundLine",
    "today",
    "yesterday",
    "dated",
    "timeName",
  ]),
  files: z.object({
    ...group(["detail", "infected", "size", "sizeSmall"]).shape,
    verdicts: names(quarantineAttachmentVerdictValues),
  }),
  actions: group([
    "release",
    "allow",
    "delete",
    "deleteName",
    "infectedReason",
    "allowedReason",
    "noReason",
    "unauthenticatedReason",
  ]),
  allow: group(["title", "body", "keep", "confirm", "openFailed"]),
  delete: group(["title", "body", "keep", "confirm", "openFailed"]),
  empty: group(["title", "line"]),
  states: group(["viewOnlyLead", "viewOnly"]),
  toasts: z.object({
    ...group([
      "released",
      "openRun",
      "allowed",
      "releaseThis",
      "deleted",
      "failedRelease",
      "failedDelete",
      "failedAllow",
      "retry",
      "forbiddenRelease",
      "forbiddenDelete",
      "forbiddenAllow",
      "rateLimited",
      "handled",
      "infected",
      "notScanned",
    ]).shape,
    causes: group(["timeout", "network", "server"]),
  }),
});

export type QuarantineWords = z.infer<typeof quarantineSchema>;

export function quarantineWords(raw: unknown): QuarantineWords {
  return z
    .object({ "email-agent": z.object({ quarantine: quarantineSchema }) })
    .parse(raw)["email-agent"].quarantine;
}
// The words of F7 (F7 §8) from the email-agent namespace, checked by Zod: its labels, reasons, checks, toasts and states.

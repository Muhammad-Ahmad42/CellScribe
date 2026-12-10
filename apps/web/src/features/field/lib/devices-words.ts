import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const plural = group(["one", "other"]);

const wordsSchema = z.object({
  ...group(["title", "line", "issue", "error", "loading", "caption"]).shape,
  count: plural,
  columns: group(["device", "owner", "lastSeen", "state", "actions"]),
  row: group(["owner", "revoke", "revokeName"]),
  lastSeen: group(["never", "neverTip", "today", "yesterday", "other"]),
  state: z.object({ active: text, silent: plural }),
  banner: z.object({ lead: plural, body: plural }),
  empty: group(["title", "line"]),
  foot: z.object({
    ...group(["more", "moreFailed", "retry"]).shape,
    showing: plural,
  }),
  panel: z.object({
    ...group(["title", "ownerLabel", "ownerPlaceholder", "problem"]).shape,
    ...group(["noPeople", "peopleFailed", "submit", "cancel"]).shape,
  }),
  code: z.object({
    ...group(["title", "line", "label", "copy", "copied", "copyFailed"]).shape,
    ...group(["hint", "expires", "announce", "replayed"]).shape,
    ...group(["done", "close", "openFailed"]).shape,
  }),
  revokeDialog: z.object({
    ...group(["title", "body", "typed", "reason", "mismatch"]).shape,
    ...group(["keep", "confirm", "openFailed"]).shape,
  }),
  toasts: z.object({
    ...group(["issued", "issueFailed", "revoked", "revokeFailed"]).shape,
    ...group(["revokedAlready", "rateLimited", "retry"]).shape,
  }),
});

export type DevicesWords = z.infer<typeof wordsSchema>;

export function devicesWords(raw: unknown): DevicesWords {
  return z.object({ devices: wordsSchema }).parse(raw).devices;
}
// The words of J16 (J16 §8) from the field.devices messages, checked by Zod.

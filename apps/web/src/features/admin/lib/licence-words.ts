import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

const group = <K extends string>(keys: readonly K[]) =>
  z.object(
    Object.fromEntries(keys.map((key) => [key, word])) as Record<
      K,
      typeof word
    >,
  );

export const licenceWordsSchema = z.object({
  title: word,
  line: word,
  loading: word,
  errorTitle: word,
  zoneNote: word,
  card: group([
    "title",
    "licensedTo",
    "status",
    "expires",
    "readOnlyFrom",
    "cellLimit",
    "workspaceLimit",
    "grace",
    "keyId",
    "cells",
    "workspaces",
    "days",
    "noLimit",
    "noLimitMark",
  ]),
  states: group(["valid", "expiring", "grace", "read_only"]),
  banners: group([
    "expiringLead",
    "expiring",
    "graceLead",
    "grace",
    "readOnlyLead",
    "readOnly",
  ]),
  features: group(["title", "included"]),
  empty: group(["title", "line"]),
  upload: group([
    "title",
    "line",
    "prompt",
    "choose",
    "input",
    "install",
    "installing",
    "cancel",
    "size",
    "ready",
    "remove",
    "list",
    "noManage",
    "nothing",
  ]),
  status: group(["ready", "removed", "refused"]),
  rules: group(["tooLarge", "wrongType", "nothing"]),
  refusals: group([
    "malformed",
    "signatureInvalid",
    "wrongOrganisation",
    "older",
  ]),
  toasts: group(["installed", "failed", "retry", "rateLimited"]),
  side: group([
    "title",
    "offline",
    "offlineValue",
    "checked",
    "checkedValue",
    "afterExpiry",
    "afterExpiryValue",
    "usage",
    "usageReason",
  ]),
});

export type LicenceWords = z.infer<typeof licenceWordsSchema>;

const messagesSchema = z.object({
  admin: z.object({ licence: licenceWordsSchema }),
});

export function licenceWords(messages: unknown): LicenceWords {
  return messagesSchema.parse(messages).admin.licence;
}
// The words of J19 (J19 §8), read from the admin.licence namespace on the server and checked by Zod.

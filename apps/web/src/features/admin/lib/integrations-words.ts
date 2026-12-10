import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, word]));
  return z.object(shape as Record<K, typeof word>);
}

const wordsSchema = z.object({
  ...group(["title", "line", "loading", "keysFailed"]).shape,
  cards: group([
    "ticketing",
    "chat",
    "keys",
    "createKey",
    "connectTicketing",
    "connectChat",
    "emptyTitle",
    "emptyTicketing",
    "emptyChat",
    "loadFailed",
  ]),
  row: group([
    "connected",
    "needsAttention",
    "notTested",
    "tested",
    "neverTested",
    "test",
    "testName",
    "secretSaved",
    "attentionLead",
    "attentionLine",
    "failureFallback",
  ]),
  connect: group([
    "name",
    "kind",
    "kindPlaceholder",
    "panel",
    "submit",
    "cancel",
    "kindMissing",
    "nameMissing",
    "nameLong",
    "fieldMissing",
    "secretKeep",
  ]),
  keys: group([
    "line",
    "caption",
    "name",
    "scopes",
    "expires",
    "created",
    "actions",
    "expiresOn",
    "expiredOn",
    "expired",
    "createdBy",
    "createdOn",
    "revoke",
    "revokeName",
    "emptyTitle",
    "emptyLine",
    "more",
    "moreFailed",
    "retry",
    "list",
  ]),
  create: group([
    "panel",
    "name",
    "scopes",
    "expires",
    "submit",
    "cancel",
    "nameMissing",
    "nameLong",
    "scopesMissing",
    "expiryInvalid",
    "expiryTooLong",
  ]),
  fresh: group([
    "title",
    "line",
    "leave",
    "label",
    "copy",
    "copied",
    "copyFailed",
    "done",
    "announce",
    "close",
  ]),
  revokeDialog: group([
    "title",
    "body",
    "typed",
    "reason",
    "mismatch",
    "keep",
    "confirm",
    "openFailed",
  ]),
  mfa: group(["mfaLead", "mfa", "verify"]),
  toasts: group([
    "connected",
    "test",
    "answered",
    "created",
    "revoked",
    "connectFailed",
    "testFailed",
    "createFailed",
    "revokeFailed",
    "retry",
    "timeout",
    "network",
    "server",
    "forbidden",
    "rateLimited",
    "gone",
    "replayed",
    "revokeNow",
  ]),
});

export type IntegrationsWords = z.infer<typeof wordsSchema>;

const messagesSchema = z.object({
  settings: z.object({ integrations: wordsSchema }),
});

export function integrationsWords(messages: unknown): IntegrationsWords {
  return messagesSchema.parse(messages).settings.integrations;
}
// J15's words (J15 §4, §7, §8, §9) from the settings.integrations namespace, read on the server and checked by Zod.

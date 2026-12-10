import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

function group<const K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, word]));
  return z.object(shape as Record<K, typeof word>);
}

const ssoSchema = z.object({
  ...group([
    "title",
    "line",
    "test",
    "save",
    "saving",
    "loading",
    "errorTitle",
    "unsaved",
  ]).shape,
  connection: group([
    "title",
    "enabled",
    "protocol",
    "issuer",
    "metadata",
    "clientId",
    "secret",
    "secretSaved",
    "secretKept",
    "replace",
    "redirect",
    "redirectHelp",
    "copy",
    "domains",
    "domainsHelp",
    "domainsList",
    "domainsPlaceholder",
  ]),
  mapping: group([
    "title",
    "line",
    "caption",
    "group",
    "role",
    "workspace",
    "actions",
    "rolePlaceholder",
    "workspacePlaceholder",
    "add",
    "remove",
    "removeEmpty",
    "removed",
    "groupFor",
    "roleFor",
    "workspaceFor",
    "emptyTitle",
    "emptyLine",
  ]),
  lastTest: group(["none", "passed", "failed"]),
  banners: group([
    "testing",
    "passed",
    "passedNoGroups",
    "failed",
    "notTested",
    "changed",
  ]),
  fresh: group(["mfaLead", "mfa", "verify"]),
  toasts: group(["saved", "saveFailed", "retry", "copied", "copyFailed"]),
  problems: group([
    "providerUrl",
    "clientId",
    "clientSecret",
    "domain",
    "group",
    "role",
    "workspace",
    "duplicate",
  ]),
});

export type SsoWords = z.infer<typeof ssoSchema>;

const settingsSchema = z.object({ sso: ssoSchema });

export function ssoWords(settings: unknown): SsoWords {
  return settingsSchema.parse(settings).sso;
}
// J5's words (J5 §8, §12) from the settings.sso namespace, checked by Zod.

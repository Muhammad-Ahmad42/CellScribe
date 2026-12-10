import {
  displayName,
  fillTemplate,
  formatInstantDayWithYear,
} from "@/lib/format";

import type { ApiKey } from "../schemas/api-keys-schema";
import type { IntegrationsWords } from "./integrations-words";

export const revokeId = (keyId: string) => `revoke-key-${keyId}`;

export function expiresText(
  key: ApiKey,
  zone: string,
  words: IntegrationsWords["keys"],
): string {
  const date = formatInstantDayWithYear(key.expires_at, zone);
  const template = key.state === "expired" ? words.expiredOn : words.expiresOn;
  return fillTemplate(template, { date });
}

export function createdText(
  key: ApiKey,
  zone: string,
  words: IntegrationsWords["keys"],
): string {
  const date = formatInstantDayWithYear(key.created_at, zone);
  if (!key.created_by) return fillTemplate(words.createdOn, { date });
  const name = displayName(key.created_by.name);
  return fillTemplate(words.createdBy, { name, date });
}

export const revokeLabel = (key: ApiKey, words: IntegrationsWords["keys"]) =>
  fillTemplate(words.revokeName, { name: displayName(key.name) });

export function revokeReason(key: ApiKey): string | undefined {
  return key.withheld_actions.find((each) => each.action === "revoke")?.reason;
}
// J15's key row text (J15 §6.2): the expiry and creation lines in the workspace zone, the Revoke name and its withheld reason.

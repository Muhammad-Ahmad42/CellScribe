import { fillTemplate, shiftDay } from "@/lib/format";
import * as z from "@/lib/zod";

import type { IntegrationsWords } from "../lib/integrations-words";
import type { ApiKeyCreate } from "./api-keys-schema";

export const KEY_NAME_MAX = 100;

export interface KeyValues {
  name: string;
  scopes: string[];
  expires_on: string;
}

export const KEY_DEFAULTS: KeyValues = { name: "", scopes: [], expires_on: "" };

export type KeyLimits = { today: string; maxDays: number };

export function keyFormSchema(
  words: IntegrationsWords["create"],
  { today, maxDays }: KeyLimits,
) {
  const latest = shiftDay(today, maxDays);
  const expiry = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);
  return z.object({
    name: z.string().check(
      z.refine((value) => value.trim().length > 0, words.nameMissing),
      z.refine((value) => value.trim().length <= KEY_NAME_MAX, words.nameLong),
    ),
    scopes: z
      .array(z.string())
      .check(z.refine((value) => value.length > 0, words.scopesMissing)),
    expires_on: z.string().check(
      z.refine((value) => expiry(value) && value > today, words.expiryInvalid),
      z.refine(
        (value) => !expiry(value) || value <= latest,
        fillTemplate(words.expiryTooLong, { days: maxDays }),
      ),
    ),
  });
}

export const toKeyRequest = (values: KeyValues): ApiKeyCreate => ({
  name: values.name.trim(),
  scopes: values.scopes,
  expires_on: values.expires_on,
});
// J15's create-key form (J15 §6.2, §8): a name, one or more scopes and an expiry after today, at most the API's longest.

import { notificationPreferenceKindValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const event = z.object({ name: text, line: text, help: z.optional(text) });

const wordsSchema = z.object({
  ...group(["title", "line", "workspace", "cardTitle", "cardLine", "help"])
    .shape,
  ...group(["save", "saving", "applies", "on", "off", "channel", "locked"])
    .shape,
  ...group(["saved", "rateLimited", "saveFailed", "saveTimeout", "forbidden"])
    .shape,
  error: text,
  events: z.record(z.enum(notificationPreferenceKindValues), event),
  empty: group(["title", "line"]),
  noWorkspace: group(["title", "line", "action"]),
});

export type PreferencesWords = z.infer<typeof wordsSchema>;

export function notificationPreferencesWords(raw: unknown): PreferencesWords {
  return wordsSchema.parse(raw);
}
// J2's words (J2 §8) from the settings.notification-preferences namespace, checked by Zod.

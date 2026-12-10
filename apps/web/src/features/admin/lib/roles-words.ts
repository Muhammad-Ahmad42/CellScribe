import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

const KEYS = [
  "title",
  "line",
  "summaryTitle",
  "summaryLine",
  "can",
  "cannot",
  "caption",
  "permission",
  "yes",
  "limited",
  "allowedName",
  "limitedName",
  "noneName",
  "limitLine",
  "cardYes",
  "cardLimited",
  "others",
  "loading",
  "errorTitle",
] as const;

export const rolesWordsSchema = z.object(
  Object.fromEntries(KEYS.map((key) => [key, word])) as Record<
    (typeof KEYS)[number],
    typeof word
  >,
);

export type RolesWords = z.infer<typeof rolesWordsSchema>;

const messagesSchema = z.object({
  settings: z.object({ roles: rolesWordsSchema }),
});

export function rolesWords(messages: unknown): RolesWords {
  return messagesSchema.parse(messages).settings.roles;
}
// The words of J4 (J4 §8), read from the settings.roles namespace on the server and checked by Zod.

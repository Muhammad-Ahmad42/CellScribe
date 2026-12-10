import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, word]));
  return z.object(shape as Record<K, typeof word>);
}

const profileSchema = z.object({
  ...group(["title", "line", "loading", "errorTitle"]).shape,
  details: group([
    "heading",
    "name",
    "email",
    "emailHelp",
    "language",
    "english",
    "languageHelp",
    "save",
    "savedLine",
    "saving",
  ]),
  appearance: group([
    "heading",
    "theme",
    "themeHelp",
    "light",
    "dark",
    "solid",
    "solidHelp",
  ]),
  signIn: group(["heading", "password", "passwordLine", "change", "opening"]),
  problems: group(["nameMissing", "nameLength"]),
  banners: group(["saveFailed", "timeout", "forbidden", "passwordFailed"]),
  toasts: group(["saved", "passwordChanged", "rateLimited"]),
});

export type ProfileWords = z.infer<typeof profileSchema>;

const settingsSchema = z.object({ profile: profileSchema });

export function profileWords(settings: unknown): ProfileWords {
  return settingsSchema.parse(settings).profile;
}
// J1's words (J1 §8) from the settings.profile namespace, checked by Zod.

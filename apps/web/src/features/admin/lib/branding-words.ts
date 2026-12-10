import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, word]));
  return z.object(shape as Record<K, typeof word>);
}

const brandingSchema = z.object({
  ...group(["title", "line", "loading", "errorTitle"]).shape,
  viewOnly: group(["lead", "line"]),
  card: group([
    "title",
    "name",
    "nameHelp",
    "logo",
    "file",
    "size",
    "uploaded",
    "sizeLine",
    "uploadedLine",
    "replace",
    "remove",
    "save",
    "nothing",
    "savedLine",
    "saving",
  ]),
  drop: group(["prompt", "choose", "input", "note"]),
  chosen: group([
    "list",
    "size",
    "ready",
    "remove",
    "wrongType",
    "tooLarge",
    "tooSmall",
  ]),
  rules: group([
    "nameMissing",
    "nameLength",
    "wrongType",
    "tooLarge",
    "tooManyPixels",
    "tooShort",
  ]),
  status: group(["ready", "refused", "removed"]),
  preview: group(["title", "hint", "unsaved", "times"]),
  banners: group([
    "partialLead",
    "partial",
    "conflictLead",
    "conflict",
    "saveFailed",
    "forbidden",
  ]),
  remove: group(["title", "body", "keep", "confirm", "openFailed"]),
  toasts: group(["saved", "removed", "removeFailed", "retry", "rateLimited"]),
});

export type BrandingWords = z.infer<typeof brandingSchema>;

const settingsSchema = z.object({ branding: brandingSchema });

export function brandingWords(settings: unknown): BrandingWords {
  return settingsSchema.parse(settings).branding;
}
// J20's words (J20 §8, §9) from the settings.branding namespace, checked by Zod.

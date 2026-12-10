import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

const homeSchema = z.object({
  greeting: z.object({ morning: text, afternoon: text, evening: text }),
  upload: text,
  noAccess: text,
});

export type HomeWords = z.infer<typeof homeSchema>;

export function homeWords(raw: unknown): HomeWords {
  return homeSchema.parse(raw);
}
// D1's header words (D1 §8): the three greetings, "Upload files" and the reason a header button is disabled, checked by Zod.

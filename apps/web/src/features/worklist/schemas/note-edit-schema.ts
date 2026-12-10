import * as z from "@/lib/zod";

export const NOTE_TEXT_MAX = 4000;

export const noteEditSchema = z.object({
  text: z.string().check(
    z.refine((text) => text.trim().length > 0, "textMissing"),
    z.maxLength(NOTE_TEXT_MAX, "textLong"),
  ),
});

export const noteDraftSchema = z.object({
  text: z.string(),
  version: z.number(),
});

export type NoteEditValues = z.infer<typeof noteEditSchema>;
// D4's note editor form (D4 §8): not empty and within the contract's 4,000 characters (B65); and its draft, with the version it began on.

import * as z from "@/lib/zod";

export const COVER_NOTE_MAX = 4000;

export const coverNoteFormSchema = z.object({
  text: z.string().check(
    z.refine((text) => text.trim().length > 0, "missing"),
    z.maxLength(COVER_NOTE_MAX, "long"),
  ),
});

export type CoverNoteValues = z.infer<typeof coverNoteFormSchema>;
// G3's cover note form (G3 §8): not empty, and within the contract's 4,000 characters.

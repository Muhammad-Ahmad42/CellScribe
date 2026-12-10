import * as z from "@/lib/zod";

const storedDraftsSchema = z.array(
  z.object({
    user: z.string(),
    scope: z.string(),
    form: z.string(),
    at: z.number(),
    values: z.string(),
  }),
);

export type StoredDraft = z.infer<typeof storedDraftsSchema>[number];

export function isStoredDrafts(value: unknown): value is StoredDraft[] {
  return storedDraftsSchema.safeParse(value).success;
}
// The shape drafts are stored in: whose, where, which form, when, and the values as JSON text.

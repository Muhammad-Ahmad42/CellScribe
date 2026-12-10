import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));
const code = z.string().check(z.regex(/^[a-z0-9]+(?:_[a-z0-9]+)*$/));

export const causeFamilyPageSchema = z.object({
  data: z.array(
    z.object({
      code,
      name: text,
      causes: z.array(z.object({ code, name: text })),
    }),
  ),
  next_cursor: z.nullable(text),
});
// The Zod shape of GET /causes (O8 §6): the workspace's cause list, its families and their causes, as one cursor page.

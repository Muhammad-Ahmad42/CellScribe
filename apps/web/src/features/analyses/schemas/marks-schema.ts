import * as z from "@/lib/zod";

export const countSchema = z.int().check(z.gte(0));
export const instantSchema = z.iso.datetime({ offset: true });
export const daySchema = z.iso.date();
export const textSchema = z.string().check(z.minLength(1));

export const partialMarkSchema = z.object({
  files_loaded: countSchema,
  files_expected: z.int().check(z.gte(1)),
  load_id: z.uuid(),
});

export const clockTimeSchema = z
  .string()
  .check(z.regex(/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/));

export const staleMarkSchema = z.object({
  last_file_at: instantSchema,
  usual_at: z.nullable(clockTimeSchema),
});

export const severityCountsSchema = z.object({
  all: countSchema,
  critical: countSchema,
  major: countSchema,
  minor: countSchema,
});

export const bandSchema = z.object({ low: z.number(), high: z.number() });

export const sparkSchema = z.object({
  values: z.array(z.nullable(z.number())).check(z.minLength(1)),
  band: z.nullable(bandSchema),
  episode_from: z.nullable(daySchema),
});
// The Zod parts the analyses answers share: counts, instants, days, the partial and stale marks, severity counts and a spark.

import * as z from "@/lib/zod";

const filled = z.string().check(z.minLength(1));

const text = z.catch(z.optional(filled), undefined);

const fieldErrorSchema = z.object({
  pointer: z.string(),
  detail: filled,
  code: text,
});

export const problemSchema = z.object({
  type: text,
  title: text,
  status: z.catch(z.optional(z.int()), undefined),
  detail: text,
  trace_id: text,
  errors: z.catch(z.optional(z.array(fieldErrorSchema)), undefined),
  required_roles: z.catch(z.optional(z.array(filled)), undefined),
});

export type Problem = z.infer<typeof problemSchema>;

export function readProblem(data: unknown): Problem | null {
  const parsed = problemSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}

const UNSAFE_SEGMENTS = new Set(["__proto__", "constructor", "prototype"]);

export function pathOf(pointer: string): string | null {
  if (pointer !== "" && !pointer.startsWith("/")) return null;
  return pointer
    .split("/")
    .filter(Boolean)
    .map((part) => part.replaceAll("~1", "/").replaceAll("~0", "~"))
    .filter((part) => !UNSAFE_SEGMENTS.has(part))
    .join(".");
}

type FieldError = NonNullable<Problem["errors"]>[number];

function byPath(
  problem: Problem | null,
  valueOf: (error: FieldError) => string | undefined,
): Record<string, string[]> {
  const found = new Map<string, string[]>();
  for (const error of problem?.errors ?? []) {
    const path = pathOf(error.pointer);
    const value = valueOf(error);
    if (path === null || value === undefined) continue;
    found.set(path, [...(found.get(path) ?? []), value]);
  }
  return Object.fromEntries(found);
}

export const fieldsOf = (problem: Problem | null) =>
  byPath(problem, ({ detail }) => detail);

export const codesOf = (problem: Problem | null) =>
  byPath(problem, ({ code }) => code);
// Reads a problem+json body (RFC 9457) and turns its errors[] pointers into safe dotted field paths, such as "/kpis/0" into "kpis.0".

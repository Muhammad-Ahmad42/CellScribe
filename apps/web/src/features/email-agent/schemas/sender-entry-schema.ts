import { type components, senderEntryKindValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { withheldSchema } from "./agent-settings-schema";

export type SenderEntry = components["schemas"]["SenderEntry"];
export type SenderEntryPage = components["schemas"]["SenderEntryPage"];
export type SenderEntryCreate = components["schemas"]["SenderEntryCreate"];

export const PATTERN_MAX = 254;
export const NOTE_MAX = 120;

const text = () => z.string().check(z.minLength(1));

export const senderEntrySchema = z.object({
  id: z.uuid(),
  pattern: text(),
  kind: z.enum(senderEntryKindValues),
  note: z.nullable(z.string()),
  added_by: z.object({ id: z.uuid(), name: text() }),
  added_at: z.iso.datetime({ offset: true }),
});

export const senderEntryPageSchema = z.object({
  data: z.array(senderEntrySchema),
  next_cursor: z.nullable(text()),
  withheld_actions: z.array(withheldSchema),
});

export interface SenderValues {
  pattern: string;
  note: string;
}

const LABEL = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";
const DOMAIN = `${LABEL}(?:\\.${LABEL})+`;
const SHAPE = new RegExp(`^(?:[a-z0-9._%+-]+@|@)${DOMAIN}$`);

export type SenderProblem =
  "patternMissing" | "patternShape" | "patternLength" | "noteLength";

export function patternProblem(pattern: string): SenderProblem | null {
  const value = pattern.trim().toLowerCase();
  if (!value) return "patternMissing";
  if (value.length > PATTERN_MAX) return "patternLength";
  return SHAPE.test(value) ? null : "patternShape";
}

export const senderFormSchema = z
  .object({ pattern: z.string(), note: z.string() })
  .check(
    z.superRefine((values, context) => {
      const problem = patternProblem(values.pattern);
      if (problem) {
        context.issues.push({
          code: "custom",
          message: problem,
          path: ["pattern"],
          input: values.pattern,
        });
      }
      if (values.note.trim().length > NOTE_MAX) {
        context.issues.push({
          code: "custom",
          message: "noteLength",
          path: ["note"],
          input: values.note,
        });
      }
    }),
  );

export function senderCreateOf(values: SenderValues): SenderEntryCreate {
  const note = values.note.trim();
  return { pattern: values.pattern.trim().toLowerCase(), note: note || null };
}
// J10's allowlist types and rules (J10 §6): an entry and its page, an address or @domain up to 254 characters, a note up to 120.

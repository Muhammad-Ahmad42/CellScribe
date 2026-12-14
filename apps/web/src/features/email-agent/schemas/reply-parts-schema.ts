import {
  authorKindValues,
  replyMessageBodyFormatValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

const text = () => z.string().check(z.minLength(1));
const factId = () => z.string().check(z.regex(/^[a-z_]+\.[A-Za-z0-9_-]+$/));
const count = () => z.int().check(z.gte(0));

export const segmentSchema = z.union([
  z.strictObject({ text: text() }),
  z.strictObject({
    figure: z.object({
      text: text(),
      fact_id: factId(),
      check: z.enum(["match", "held"]),
    }),
  }),
]);

export const textBlockSchema = z.union([
  z.strictObject({
    kind: z.literal("paragraph"),
    segments: z.array(segmentSchema).check(z.minLength(1)),
  }),
  z.strictObject({
    kind: z.literal("list"),
    items: z
      .array(z.array(segmentSchema).check(z.minLength(1)))
      .check(z.minLength(1)),
  }),
]);

export const gateCheckSchema = z.object({
  label: text(),
  state: z.enum(["passed", "failed", "not_checked"]),
  passed_by: z.nullable(z.enum(["gate", "release"])),
  released_by_name: z.nullable(text()),
});

export const replyMessageSchema = z.object({
  sender_name: text(),
  sender_address: z.email(),
  received_at: z.iso.datetime({ offset: true }),
  subject: z.string(),
  body: z.object({
    format: z.enum(replyMessageBodyFormatValues),
    content: z.string(),
  }),
  gate_checks: z.array(gateCheckSchema),
});

export const replyDraftSchema = z.object({
  subject: text(),
  attachments: z.array(z.object({ name: text() })),
  body: z.array(textBlockSchema),
  written_by: z.object({
    kind: z.enum(authorKindValues),
    name: text(),
    user_id: z.nullable(z.uuid()),
  }),
  written_at: z.iso.datetime({ offset: true }),
  number_check: z.object({
    matched: count(),
    total: count(),
    mismatches: z.array(
      z.object({ figure: text(), source_value: z.nullable(text()) }),
    ),
  }),
  fallback: z.nullable(
    z.object({
      sentence: text(),
      facts: z.array(
        z.object({
          label: text(),
          value: z.nullable(z.number()),
          unit: text(),
          fact_id: factId(),
        }),
      ),
    }),
  ),
});
// The parts of a reply read (F5 §6): text segments and blocks, the gate's checks, the incoming message and the draft.

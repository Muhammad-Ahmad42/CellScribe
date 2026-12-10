import {
  type components,
  emailAttachmentScanValues,
  emailStateValues,
  holdReasonValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { senderSchema, stateDetailSchema } from "./emails-schema";

export type Email = components["schemas"]["Email"];
export type EmailAttachment = components["schemas"]["EmailAttachment"];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });

const attachmentSchema = z.object({
  name: text(),
  media_type: text(),
  bytes: z.int().check(z.gte(0)),
  scan: z.enum(emailAttachmentScanValues),
  load_id: z.nullable(z.uuid()),
  health_score: z.nullable(z.int().check(z.gte(0), z.lte(100))),
});

const checkSchema = z.object({
  check: z.enum(["allowlist", "authentication", "files", "scan"]),
  result: z.enum(["passed", "failed", "not_checked"]),
  detail: z.nullable(text()),
});

export const emailSchema = z.object({
  id: z.uuid(),
  thread_id: z.uuid(),
  received_at: instant(),
  sender: senderSchema,
  subject: z.string(),
  body: z.nullable(
    z.object({ format: z.enum(["html", "text"]), content: z.string() }),
  ),
  attachments: z.array(attachmentSchema),
  gate_checks: z.array(checkSchema).check(z.maxLength(4)),
  hold: z.nullable(
    z.object({
      reason: z.enum(holdReasonValues),
      stage: z.enum(["gate", "sorting"]),
      at: instant(),
    }),
  ),
  release: z.nullable(z.object({ by_name: text(), at: instant() })),
  run_id: z.nullable(z.uuid()),
  state: z.enum(emailStateValues),
  state_detail: stateDetailSchema,
});
// The Zod schema of getEmail's answer (F3 §6): one email with its untrusted body, files, gate checks, hold, release and run.

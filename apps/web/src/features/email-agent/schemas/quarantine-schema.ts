import {
  authResultValues,
  type components,
  holdReasonValues,
  quarantineAttachmentVerdictValues,
  quarantineCheckResultValues,
  quarantinedEmailAllowed_actionsValues,
  quarantinedEmailHeld_atValues,
  quarantinedEmailStatusValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type QuarantineItem = components["schemas"]["QuarantineItem"];
export type QuarantinePage = components["schemas"]["QuarantinePage"];
export type QuarantinedEmail = components["schemas"]["QuarantinedEmail"];
export type QuarantineReleaseAccepted =
  components["schemas"]["QuarantineReleaseAccepted"];
export type AllowlistEntry = components["schemas"]["AllowlistEntry"];
export type HoldReason = components["schemas"]["HoldReason"];
export type QuarantineAttachment =
  components["schemas"]["QuarantineAttachment"];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });
const person = () => z.object({ id: z.uuid(), name: text() });
const sender = () =>
  z.object({ address: text(), display_name: z.nullable(text()) });
const check = () => z.object({ result: z.enum(quarantineCheckResultValues) });
const auth = () => z.enum(authResultValues);

const itemSchema = z.object({
  id: z.uuid(),
  from: sender(),
  subject: z.nullable(z.string()),
  received_at: instant(),
  held_at: z.enum(quarantinedEmailHeld_atValues),
  reasons: z.array(z.enum(holdReasonValues)),
  attachment_count: z.int().check(z.gte(0)),
});

export const quarantinePageSchema = z.object({
  data: z.array(itemSchema),
  total: z.int().check(z.gte(0)),
  next_cursor: z.nullable(text()),
});

export const quarantinedEmailSchema = z.object({
  ...itemSchema.shape,
  checks: z.object({
    allowlist: check(),
    authentication: z.object({
      ...check().shape,
      results: z.nullable(
        z.object({ spf: auth(), dkim: auth(), dmarc: auth() }),
      ),
    }),
    attachments: check(),
    rate_limit: check(),
  }),
  attachments: z.array(
    z.object({
      name: text(),
      media_type: text(),
      size_bytes: z.int().check(z.gte(0)),
      verdict: z.enum(quarantineAttachmentVerdictValues),
      threat_name: z.nullable(text()),
    }),
  ),
  body_text: z.nullable(z.string()),
  sender_allowed: z.boolean(),
  status: z.enum(quarantinedEmailStatusValues),
  released_by: z.nullable(person()),
  released_at: z.nullable(instant()),
  allowed_actions: z.array(z.enum(quarantinedEmailAllowed_actionsValues)),
  withheld_actions: z.array(
    z.object({
      action: text(),
      code: z.enum(withheldActionCodeValues),
      reason: text(),
      required_roles: z.array(text()),
    }),
  ),
});

export const quarantineReleaseAcceptedSchema = z.object({
  email_id: z.uuid(),
  released_by: person(),
  released_at: instant(),
  job: z.object({ id: z.string().check(z.regex(/^[0-9]+$/)) }),
});

export const allowlistEntrySchema = z.object({
  id: z.uuid(),
  pattern: text(),
  added_by: person(),
  added_at: instant(),
});
// The quarantine reads and writes (F7 §6) as the contract types them, with the Zod schemas the live service parses each answer with.

import type {
  QuarantineAttachment,
  QuarantinedEmail,
  QuarantineItem,
} from "../schemas/quarantine-schema";

type Checks = QuarantinedEmail["checks"];
type Held = Partial<QuarantinedEmail> &
  Pick<
    QuarantinedEmail,
    "id" | "from" | "subject" | "received_at" | "reasons" | "body_text"
  >;

const passed = { result: "passed" } as const;
const skipped = { result: "not_checked" } as const;
const failed = { result: "failed" } as const;

export const checksOf = (changes: Partial<Checks> = {}): Checks => ({
  allowlist: passed,
  authentication: {
    ...passed,
    results: { spf: "pass", dkim: "pass", dmarc: "pass" },
  },
  attachments: passed,
  rate_limit: passed,
  ...changes,
});

export const failedCheck = failed;
export const notChecked = skipped;

export const fileOf = (
  name: string,
  media_type: string,
  size_bytes: number,
  changes: Partial<QuarantineAttachment> = {},
): QuarantineAttachment => ({
  name,
  media_type,
  size_bytes,
  verdict: "allowed",
  threat_name: null,
  ...changes,
});

export function heldEmail(held: Held): QuarantinedEmail {
  const attachments = held.attachments ?? [];
  return {
    held_at: "gate",
    attachment_count: attachments.length,
    checks: checksOf(),
    attachments,
    sender_allowed: false,
    status: "held",
    released_by: null,
    released_at: null,
    allowed_actions: ["release", "delete", "allow_sender"],
    withheld_actions: [],
    ...held,
  };
}

export function itemOf(email: QuarantinedEmail): QuarantineItem {
  const { id, from, subject, received_at, held_at } = email;
  const { reasons, attachment_count } = email;
  return { id, from, subject, received_at, held_at, reasons, attachment_count };
}
// Mock only: the builders of the held-email fixtures, a record with its defaults, a check, a file, and the list's row of a record.

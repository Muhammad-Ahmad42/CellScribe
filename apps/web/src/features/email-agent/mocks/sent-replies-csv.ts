import type { SentReply } from "../schemas/sent-reply-schema";

const HEADER = [
  "Subject",
  "Kind",
  "To",
  "Released",
  "Approved by",
  "Sent",
  "Thread",
];
const ZONE_OFFSET_MS = 3 * 3_600_000;
const FORMULA = /^[=+\-@\t\r]/;

const KINDS: Readonly<Record<SentReply["kind"], string>> = {
  reply: "Reply",
  complaint_reply: "Complaint reply",
  external_reply: "External reply",
};

const RELEASES: Readonly<Record<SentReply["release"], string>> = {
  on_its_own: "On its own",
  approved: "Approved",
  edited_and_approved: "Edited and approved",
};

export function guardedCell(value: string): string {
  const safe = FORMULA.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

function sentWithOffset(at: string): string {
  const shifted = new Date(Date.parse(at) + ZONE_OFFSET_MS).toISOString();
  return `${shifted.slice(0, 19)}+03:00`;
}

export function sentRepliesCsv(rows: readonly SentReply[]): string {
  const lines = rows.map((row) =>
    [
      row.subject,
      KINDS[row.kind],
      row.recipients.map(({ label }) => label).join("; "),
      RELEASES[row.release],
      row.approver?.name ?? "",
      sentWithOffset(row.sent_at),
      row.thread_subject,
    ]
      .map(guardedCell)
      .join(","),
  );
  return `${[HEADER.join(","), ...lines].join("\n")}\n`;
}
// Mock only: the export's CSV as the API writes it (F6 §7), formula cells prefixed with an apostrophe.

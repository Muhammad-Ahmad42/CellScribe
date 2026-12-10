import type { Email, EmailAttachment } from "../schemas/email-schema";
import type { EmailListItem } from "../schemas/emails-schema";
import { maskedSubject } from "./held-subject";

const SHEET =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const DAILY_FILES = [
  "KPI_NR_17Nov.xlsx",
  "KPI_LTE_17Nov.xlsx",
  "KPI_NR_17Nov_mobility.xlsx",
  "KPI_NR_17Nov_throughput.xlsx",
] as const;
const LOAD_ID = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";

function attachmentsOf(item: EmailListItem): EmailAttachment[] {
  const held = item.state === "quarantined";
  return Array.from({ length: item.attachment_count }, (_, index) => {
    const name = held
      ? "statement.pdf"
      : (DAILY_FILES[index] ?? `attachment-${index + 1}.xlsx`);
    const daily = item.email_type === "kpi_report";
    return {
      name,
      media_type: held ? "application/pdf" : SHEET,
      bytes: held ? 240000 : 7_400_000,
      scan: "clean",
      load_id: daily ? LOAD_ID : null,
      health_score: daily ? 91 - index : null,
    };
  });
}

function checksOf(item: EmailListItem): Email["gate_checks"] {
  const { hold_reason: reason } = item.state_detail;
  if (!reason) {
    return [
      { check: "allowlist", result: "passed", detail: item.sender.address },
      {
        check: "authentication",
        result: "passed",
        detail: "SPF pass · DKIM pass · DMARC pass",
      },
      { check: "files", result: "passed", detail: null },
      { check: "scan", result: "passed", detail: null },
    ];
  }
  return [
    { check: "allowlist", result: "failed", detail: null },
    { check: "authentication", result: "not_checked", detail: null },
    { check: "files", result: "not_checked", detail: null },
    { check: "scan", result: "not_checked", detail: null },
  ];
}

export function emailOf(item: EmailListItem): Email {
  const { hold_reason: reason } = item.state_detail;
  return {
    id: item.id,
    thread_id: item.thread_id,
    received_at: item.received_at,
    sender: item.sender,
    subject: reason ? maskedSubject(item.subject) : item.subject,
    body: reason
      ? null
      : { format: "text", content: `${item.subject}\n\nThank you.` },
    attachments: attachmentsOf(item),
    gate_checks: checksOf(item),
    hold: reason ? { reason, stage: "gate", at: item.received_at } : null,
    release: null,
    run_id: reason ? null : `019b${item.id.slice(4)}`,
    state: item.state,
    state_detail: item.state_detail,
  };
}
// Mock only: one email as F3 reads it, built from its row: its files, the gate's four checks, and a held email with no body and no run.

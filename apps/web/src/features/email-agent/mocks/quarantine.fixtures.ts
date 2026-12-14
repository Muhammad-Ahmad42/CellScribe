import type { QuarantinedEmail } from "../schemas/quarantine-schema";
import {
  checksOf,
  failedCheck,
  fileOf,
  heldEmail,
  itemOf,
  notChecked,
} from "./quarantine-build";

export const HELD_IDS = {
  lunch: "019a8d2e-5c6d-7e7f-8a8b-9c0d1e2f3a01",
  alarm: "019a8d2e-5c6d-7e7f-8a8b-9c0d1e2f3a02",
  payment: "019a8d2e-5c6d-7e7f-8a8b-9c0d1e2f3a03",
  infected: "019a8d2d-4b5c-7d6e-8f7a-8b9c0d1e2f01",
  cells: "019a8d2e-5c6d-7e7f-8a8b-9c0d1e2f3a05",
  photos: "019a8d2e-5c6d-7e7f-8a8b-9c0d1e2f3a06",
  statement: "019a8d26-7a8b-7c9d-8e0f-1a2b3c4d5e01",
  report: "019a8d2e-5c6d-7e7f-8a8b-9c0d1e2f3a08",
  notScanned: "019a8d2e-5c6d-7e7f-8a8b-9c0d1e2f3a09",
} as const;

const engineer = { address: "r.engineer@example.com", display_name: null };
const unauthenticated = {
  ...checksOf(),
  authentication: {
    result: "failed",
    results: { spf: "softfail", dkim: "none", dmarc: "fail" },
  },
} satisfies QuarantinedEmail["checks"];

const HOSTILE = [
  "Our bank details changed. Pay to the new account today.",
  '<script>fetch("https://pay.example/steal")</script>',
  '<img src="https://pay.example/pixel.png" onerror="alert(1)">',
  "https://pay.example/login",
  "Invoice: \\u202efdp.exe",
  "Questions: [name], [phone number].",
].join("\n");

const details: QuarantinedEmail[] = [
  heldEmail({
    id: HELD_IDS.lunch,
    from: engineer,
    subject: "Lunch on Friday?",
    received_at: "2026-11-18T05:22:00Z",
    held_at: "sorting",
    reasons: ["unknown_type"],
    body_text: "Hi team, shall we meet on Friday at noon? Ask [name] to book.",
  }),
  heldEmail({
    id: HELD_IDS.alarm,
    from: { address: "noc-alerts@example.com", display_name: null },
    subject: "Alarm 4471: link down",
    received_at: "2026-11-18T05:15:00Z",
    reasons: ["sender_limit"],
    checks: checksOf({ rate_limit: failedCheck }),
    body_text: "Link down on the transport ring. Call [phone number].",
  }),
  heldEmail({
    id: HELD_IDS.payment,
    from: {
      address: "accounts@finance-team.example",
      display_name: "Finance team",
    },
    subject: "Payment details changed",
    received_at: "2026-11-18T04:48:00Z",
    reasons: ["authentication_failed", "sender_not_allowed"],
    checks: { ...unauthenticated, allowlist: failedCheck },
    body_text: HOSTILE,
  }),
  heldEmail({
    id: HELD_IDS.infected,
    from: engineer,
    subject: "Week 46 KPI export",
    received_at: "2026-11-18T04:30:00Z",
    reasons: ["infected"],
    checks: checksOf({ attachments: failedCheck }),
    attachments: [
      fileOf("week46_kpis.zip", "application/zip", 2_400_000, {
        verdict: "infected",
        threat_name: "Eicar-Test-Signature",
      }),
    ],
    sender_allowed: true,
    allowed_actions: ["delete"],
    withheld_actions: [
      {
        action: "release",
        code: "infected_attachment",
        reason:
          "An attachment failed the virus scan, so this email can't be released.",
        required_roles: [],
      },
    ],
    body_text: "Here is the week 46 export. [name]",
  }),
  heldEmail({
    id: HELD_IDS.cells,
    from: { address: "planning@example.com", display_name: null },
    subject: "Cell list for the new cluster",
    received_at: "2026-11-18T04:02:00Z",
    reasons: ["type_not_allowed"],
    checks: checksOf({ attachments: failedCheck }),
    attachments: [
      fileOf(
        "cells.xlsm",
        "application/vnd.ms-excel.sheet.macroEnabled.12",
        310_000,
        {
          verdict: "type_not_allowed",
        },
      ),
    ],
    sender_allowed: true,
    body_text: "The new cluster cells are attached. Contact [name].",
  }),
  heldEmail({
    id: HELD_IDS.photos,
    from: { address: "field.team@example.com", display_name: null },
    subject: "Site photos",
    received_at: "2026-11-18T03:40:00Z",
    reasons: ["too_large"],
    checks: checksOf({ attachments: failedCheck }),
    attachments: [
      fileOf("site_photos.zip", "application/zip", 74_000_000, {
        verdict: "too_large",
      }),
      fileOf("history_2025.zip", "application/zip", 8_100_000, {
        verdict: "archive_limits",
      }),
    ],
    sender_allowed: true,
    body_text: "Photos from the site visit on [name]'s ring.",
  }),
  heldEmail({
    id: HELD_IDS.statement,
    from: { address: "billing@unknown-sender.example", display_name: null },
    subject: "Account statement",
    received_at: "2026-11-18T03:12:00Z",
    reasons: ["sender_not_allowed"],
    checks: checksOf({
      allowlist: failedCheck,
      authentication: { ...notChecked, results: null },
      rate_limit: notChecked,
    }),
    attachments: [fileOf("statement.pdf", "application/pdf", 240_000)],
    body_text:
      "Dear customer, your statement for [name] is attached. Call [phone number] with questions.",
  }),
  heldEmail({
    id: HELD_IDS.report,
    from: { address: "oss-scheduler@vendor.example", display_name: null },
    subject: "Daily KPI report, North region",
    received_at: "2026-11-18T03:05:00Z",
    reasons: ["sender_not_allowed"],
    checks: checksOf({ allowlist: failedCheck }),
    attachments: [
      fileOf(
        "KPI_NR_18Nov.xlsx",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        9_800_000,
      ),
    ],
    body_text: "The daily report for the North region is attached.",
  }),
];

const notScanned = heldEmail({
  id: HELD_IDS.notScanned,
  from: engineer,
  subject: "Week 47 KPI export",
  received_at: "2026-11-18T03:52:00Z",
  reasons: ["scan_unavailable"],
  checks: checksOf({ attachments: notChecked }),
  attachments: [
    fileOf("week47_kpis.zip", "application/zip", 1_850_000, {
      verdict: "not_checked",
    }),
  ],
  sender_allowed: true,
  allowed_actions: ["delete"],
  withheld_actions: [
    {
      action: "release",
      code: "quarantine_not_scanned",
      reason:
        "Some of this email was never scanned for viruses, so it can't be released.",
      required_roles: [],
    },
  ],
  body_text: "Here is the week 47 export. [name]",
});

function longDetails(count: number): QuarantinedEmail[] {
  return Array.from({ length: count }, (_, index) =>
    heldEmail({
      id: `019a8d3${String(index % 10)}-0000-7000-8000-${String(index).padStart(12, "0")}`,
      from: { address: `sender${index + 1}@example.com`, display_name: null },
      subject: `Held email ${index + 1}`,
      received_at: new Date(
        Date.parse("2026-11-18T03:00:00Z") - index * 60_000,
      ).toISOString(),
      reasons: ["sender_not_allowed"],
      checks: checksOf({ allowlist: failedCheck }),
      body_text: "A short note from [name].",
    }),
  );
}

export const quarantineFixtures = {
  details,
  notScanned,
  list: details.map(itemOf),
  long: longDetails(60).map(itemOf),
  longDetails: () => longDetails(60),
  empty: [] as QuarantinedEmail[],
};
// Mock only: the eight held emails of 18 Nov as the admin reads them, one never scanned apart, and a list of 60.

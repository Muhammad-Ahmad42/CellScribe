import type { HeldEmail, QuarantineNoticeEmailProps } from "../src/quarantine-notice-copy.ts";

const WORKSPACE_ID = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const at = (time: string, day = 18): string => `2026-11-${String(day)}T${time}:00Z`;

const base = {
  brand: { name: "Sample Telecom", hasLogo: true },
  workspace: { id: WORKSPACE_ID, name: "North region", timeZone: "Asia/Riyadh" },
  quarantineLink: `https://app.cellscribe.example/w/${WORKSPACE_ID}/email-agent/quarantine`,
  preferencesLink: `https://app.cellscribe.example/account/notification-preferences?workspace=${WORKSPACE_ID}`,
};

const report: HeldEmail = {
  id: "019a8d2e-5c6d-7e7f-8a8b-9c0d1e2f3a08",
  fromAddress: "oss-scheduler@example.net",
  authentication: "passed",
  receivedAt: at("03:05"),
  reasons: ["sender_not_allowed"],
  heldAt: "gate",
  attachments: { count: 1, infected: 0 },
};

const notice = (email: HeldEmail): Extract<QuarantineNoticeEmailProps, { variant: "notice" }> => ({ ...base, variant: "notice", sentAt: email.receivedAt, email });

const held = notice(report);

const longText = "radio performance and optimisation team for the long coastal corridor sites on bands n78 and n41, covering every district";
const longAddress = `${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(57)}.example`;

const markerContent = {
  subject: "MARKER-SUBJECT-7Q",
  displayName: "MARKER-NAME-7Q",
  attachmentNames: ["MARKER-FILE-7Q.xlsx"],
  text: "MARKER-TEXT-7Q",
};

const floodRows = Array.from({ length: 10 }, (_unused, index) => ({
  receivedAt: new Date(Date.parse(at("12:04", 17)) - index * 60_000).toISOString(),
  fromAddress: "noc-alerts@example.com",
  reason: "sender_limit" as const,
}));

export const quarantineNoticeFixtures = {
  held,
  digest: {
    ...base,
    variant: "digest",
    sentAt: at("04:05"),
    digest: {
      lastNoticeAt: at("03:05"),
      heldCount: 3,
      infectedCount: 0,
      byReason: [
        { reason: "sender_not_allowed", count: 1 },
        { reason: "too_large", count: 1 },
        { reason: "type_not_allowed", count: 1 },
      ],
      latest: [
        { receivedAt: at("04:02"), fromAddress: "planning@example.com", reason: "type_not_allowed" },
        { receivedAt: at("03:40"), fromAddress: "field.team@example.com", reason: "too_large" },
        { receivedAt: at("03:12"), fromAddress: "billing@unknown-sender.example", reason: "sender_not_allowed" },
      ],
    },
  },
  digestWithInfected: {
    ...base,
    variant: "digest",
    sentAt: at("05:05"),
    digest: {
      lastNoticeAt: at("04:05"),
      heldCount: 2,
      infectedCount: 1,
      byReason: [
        { reason: "infected", count: 1 },
        { reason: "authentication_failed", count: 1 },
        { reason: "sender_not_allowed", count: 1 },
      ],
      latest: [
        { receivedAt: at("04:48"), fromAddress: "accounts@example.org", reason: "authentication_failed" },
        { receivedAt: at("04:30"), fromAddress: "r.engineer@example.com", reason: "infected" },
      ],
    },
  },
  infected: notice({
    ...report,
    id: "019a8d2d-4b5c-7d6e-8f7a-8b9c0d1e2f01",
    fromAddress: "r.engineer@example.com",
    receivedAt: at("04:30"),
    reasons: ["infected"],
    attachments: { count: 1, infected: 1 },
  }),
  notScanned: notice({
    ...report,
    id: "019a8d2e-5c6d-7e7f-8a8b-9c0d1e2f3a09",
    fromAddress: "r.engineer@example.com",
    receivedAt: at("03:52"),
    reasons: ["scan_unavailable"],
  }),
  authenticationFailed: notice({
    ...report,
    id: "019a8d2e-5c6d-7e7f-8a8b-9c0d1e2f3a03",
    fromAddress: "accounts@example.org",
    authentication: "failed",
    receivedAt: at("04:48"),
    reasons: ["authentication_failed", "sender_not_allowed"],
    attachments: { count: 0, infected: 0 },
  }),
  sorting: notice({
    ...report,
    id: "019a8d2e-5c6d-7e7f-8a8b-9c0d1e2f3a01",
    fromAddress: "r.engineer@example.com",
    receivedAt: at("05:22"),
    reasons: ["unknown_type"],
    heldAt: "sorting",
    attachments: { count: 0, infected: 0 },
  }),
  flood: {
    ...base,
    variant: "digest",
    sentAt: at("12:05", 17),
    digest: {
      lastNoticeAt: at("11:05", 17),
      heldCount: 46,
      infectedCount: 0,
      byReason: [
        { reason: "sender_limit", count: 44 },
        { reason: "workspace_limit", count: 2 },
      ],
      latest: floodRows,
    },
  },
  nameOnly: { ...held, brand: { name: "Sample Telecom", hasLogo: false } },
  longValues: {
    ...held,
    brand: { name: `Sample Telecom ${longText}`.slice(0, 120), hasLogo: true },
    email: { ...report, fromAddress: longAddress, reasons: ["sender_not_allowed", "too_large", "type_not_allowed", "archive_limits"] },
  },
  contentMarkers: { ...held, email: { ...report, ...markerContent } },
} satisfies Record<string, QuarantineNoticeEmailProps>;

export const quarantineContentMarkers = [markerContent.subject, markerContent.displayName, ...markerContent.attachmentNames, markerContent.text];
// M9 quarantine fixtures: the notice at the gate, after sorting, infected and failed authentication, the digests, a flood and edge cases.

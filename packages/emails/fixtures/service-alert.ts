import type { ServiceAlertEmailProps } from "../emails/service-alert.tsx";

const WEB = "https://app.cellscribe.example";
const NORTH_REGION_ID = "8d0c5f2a-41e7-4b6a-9c3d-2f7a1e6b0412";
const ORGANISATION_ID = "org-sample-telecom";
const northRegion = { id: NORTH_REGION_ID, name: "North region", timeZone: "Asia/Riyadh" };
const organisation = { id: ORGANISATION_ID, name: "Sample Telecom" };
const branding = { displayName: "Sample Telecom", hasLogo: true };
const workspaceLink = (path: string): string => `${WEB}/w/${NORTH_REGION_ID}/${path}`;

const longSource = "OSS daily KPI report for the North region coastal corridor sites on bands n78 and n41, covering every district and sector".slice(0, 120);
const longMailbox = `kpi-reports@${"n1.".repeat(73)}mail.cellscribe.example`;

const lateAlert = {
  kind: "report_late",
  sourceLabel: "OSS daily KPI report",
  usualAt: "06:00",
  alertAfter: "06:30",
  minutesLate: 30,
  lastArrivedAt: "2026-11-17T03:12:00Z",
  mailboxAddress: "kpi-reports@mail.cellscribe.example",
} as const;

const rowsAlert = {
  kind: "parse_failed",
  fileName: "KPI_NR_17Nov.xlsx",
  receivedAt: "2026-11-18T03:12:00Z",
  rowsRejected: 214,
  reason: null,
  rejects: [
    { row: 12, column: "Cell name", reason: "The cell isn't in this workspace's cell list" },
    { row: 418, column: "Date", reason: "The date can't be read" },
    { row: 977, column: "Cell name", reason: "The same cell and day appear twice" },
    { row: 1204, column: "Date", reason: "The date is outside the file's period" },
    { row: 1866, column: "Cell name", reason: "The cell isn't in this workspace's cell list" },
  ],
} as const;

const reportLate: ServiceAlertEmailProps = {
  audience: "workspace_admin",
  alert: lateAlert,
  branding,
  workspace: northRegion,
  organisation,
  sentAt: "2026-11-18T03:30:00Z",
  href: workspaceLink("settings/service-health"),
};

const parseFailedRows: ServiceAlertEmailProps = {
  ...reportLate,
  alert: rowsAlert,
  sentAt: "2026-11-18T03:13:00Z",
  href: workspaceLink("analyses/loads/load-failed-17nov"),
};

const deviceSilentAdmin: ServiceAlertEmailProps = {
  ...reportLate,
  alert: {
    kind: "device_silent",
    ownerName: "Usman Example",
    model: "Pixel 8",
    os: "Android 14",
    appVersion: "1.2.0",
    lastSeenAt: "2026-11-15T05:20:00Z",
    silentDays: 3,
  },
  sentAt: "2026-11-18T05:20:00Z",
  href: workspaceLink("settings/devices"),
};

export const serviceAlertFixtures = {
  reportLate,
  healthLow: {
    ...reportLate,
    alert: { kind: "data_health_low", day: "2026-11-17", score: 74, threshold: 80, scoredAt: "2026-11-18T03:20:00Z" },
    sentAt: "2026-11-18T03:20:00Z",
    href: workspaceLink("analyses/loads/load-below-threshold"),
  },
  parseFailedRows,
  parseFailedFile: {
    ...parseFailedRows,
    alert: { ...rowsAlert, rowsRejected: 0, reason: "No column is mapped to the cell name.", rejects: [] },
  },
  overBudget: {
    ...reportLate,
    alert: { kind: "ai_spend_over", currency: "USD", spent: 5.62, budget: 5, heldJobs: 2, passedAt: "2026-11-18T05:12:00Z", resetsAt: "2026-11-18T21:00:00Z" },
    sentAt: "2026-11-18T05:12:00Z",
  },
  licenceExpiring: {
    ...reportLate,
    audience: "org_admin",
    alert: { kind: "licence_expiring", licensedTo: "Sample Telecom", expiresAt: "2026-12-10T00:00:00Z", daysLeft: 22, graceDays: 30, readOnlyFrom: "2027-01-09T00:00:00Z" },
    workspace: null,
    sentAt: "2026-11-18T05:40:00Z",
    href: `${WEB}/org/${ORGANISATION_ID}/licence`,
  },
  deviceSilentAdmin,
  deviceSilentEngineer: { ...deviceSilentAdmin, audience: "field_engineer", href: workspaceLink("field/sync") },
  noLogo: { ...reportLate, branding: { ...branding, hasLogo: false } },
  longValues: { ...reportLate, alert: { ...lateAlert, sourceLabel: longSource, mailboxAddress: longMailbox } },
} satisfies Record<string, ServiceAlertEmailProps>;
// M10 service alert fixtures: every kind and audience, no logo, and long values, on the 18 Nov 2026 reference morning.

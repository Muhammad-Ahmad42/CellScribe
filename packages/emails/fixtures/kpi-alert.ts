import type { KpiAlertEmailProps } from "../emails/kpi-alert.tsx";

const WEB = "https://app.cellscribe.example";
const NORTH_REGION_ID = "8d0c5f2a-41e7-4b6a-9c3d-2f7a1e6b0412";
const RUN_ID = "run-2026-11-17";
const NORTH_CLUSTER_ID = "grp-north-cluster";
const SOUTH_CLUSTER_ID = "grp-south-cluster";

const analysisLink = (groupId: string): string => `${WEB}/w/${NORTH_REGION_ID}/analyses/${RUN_ID}?group=${groupId}`;
const preferencesLink = `${WEB}/account/notification-preferences?workspace=${NORTH_REGION_ID}`;

const below: KpiAlertEmailProps = {
  direction: "below",
  partial: null,
  link: "analysis",
  branding: { displayName: "Sample Telecom", hasLogo: true },
  workspace: { id: NORTH_REGION_ID, name: "North region", timeZone: "Asia/Riyadh" },
  group: { name: "North cluster", cellCount: 214 },
  kpi: { name: "PSCell change success", inSentence: "PSCell change success", unit: "%", decimals: 1 },
  threshold: 70,
  day: "2026-11-17",
  value: 66.8,
  checkedAt: "2026-11-18T03:45:00Z",
  listName: "RAN optimisation",
  href: analysisLink(NORTH_CLUSTER_ID),
  preferencesHref: preferencesLink,
};

export const kpiAlertFixtures = {
  below,
  above: {
    ...below,
    direction: "above",
    group: { name: "South cluster", cellCount: 188 },
    kpi: { name: "Call drop rate", inSentence: "call drop rate", unit: "%", decimals: 1 },
    threshold: 2,
    value: 2.4,
    listName: "Optimisation team",
    href: analysisLink(SOUTH_CLUSTER_ID),
  },
  partial: { ...below, partial: { filesLoaded: 3, filesExpected: 4 } },
  worklistV1: {
    ...below,
    link: "worklist",
    href: `${WEB}/w/${NORTH_REGION_ID}/issues?group=${NORTH_CLUSTER_ID}&day=2026-11-17`,
  },
  noLogo: { ...below, branding: { displayName: "Sample Telecom", hasLogo: false } },
  notMember: { ...below, preferencesHref: null },
} satisfies Record<string, KpiAlertEmailProps>;
// M5 KPI alert fixtures: below, above, partial day, worklist link, no logo and an address that is not a member.

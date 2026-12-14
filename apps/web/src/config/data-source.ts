export type DataSource = "mock" | "live";
export type ServiceSource = "mock" | "http";

export const SOURCE_KEYS = [
  "session",
  "events",
  "approvals",
  "account",
  "analyses",
  "reports",
  "worklist",
  "emailAgent",
  "workspaces",
  "admin",
  "approvalReasons",
  "network",
  "changes",
  "ask",
  "knowledge",
  "field",
  "managerPages",
] as const;
export type SourceKey = (typeof SOURCE_KEYS)[number];

const setting = process.env.NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE;

export const DATA_SOURCE: DataSource = setting === "live" ? "live" : "mock";

export const DEV_PAGES_OPEN =
  setting === "mock" ||
  (setting === undefined && process.env.NODE_ENV === "development");

export const SOURCE_FOLDERS: Readonly<Record<SourceKey, string>> = {
  session: "lib/session/services",
  events: "lib/realtime/services",
  approvals: "features/approvals/services",
  account: "features/account/services",
  analyses: "features/analyses/services",
  reports: "features/reports/services",
  worklist: "features/worklist/services",
  emailAgent: "features/email-agent/services",
  workspaces: "features/workspaces/services",
  admin: "features/admin/services",
  approvalReasons: "lib/approvals/services",
  network: "features/network/services",
  changes: "features/changes/services",
  ask: "features/ask/services",
  knowledge: "features/knowledge/services",
  field: "features/field/services",
  managerPages: "features/manager/services",
};

const MOCK_BUILD_SOURCES: Readonly<Record<SourceKey, ServiceSource>> = {
  session: "mock",
  events: "mock",
  approvals: "mock",
  account: "mock",
  analyses: "mock",
  reports: "mock",
  worklist: "mock",
  emailAgent: "mock",
  workspaces: "mock",
  admin: "mock",
  approvalReasons: "mock",
  network: "mock",
  changes: "mock",
  ask: "mock",
  knowledge: "mock",
  field: "mock",
  managerPages: "mock",
};

export function sourceOf(key: SourceKey): ServiceSource {
  return DATA_SOURCE === "live" ? "http" : MOCK_BUILD_SOURCES[key];
}

export function servesMockData(): boolean {
  return SOURCE_KEYS.some((key) => sourceOf(key) === "mock");
}

export function sourceAliases(): Record<string, string> {
  const swapped = SOURCE_KEYS.filter((key) => sourceOf(key) === "http");
  return Object.fromEntries(
    swapped.map((key) => [
      `@/${SOURCE_FOLDERS[key]}/*.mock`,
      `./src/${SOURCE_FOLDERS[key]}/*.http.ts`,
    ]),
  );
}

export const PAGE_EXTENSIONS: string[] = DEV_PAGES_OPEN
  ? ["dev.tsx", "tsx", "ts"]
  : ["tsx", "ts"];

export const LIVE_SETTINGS = [
  "CELLSCRIBE_API_URL",
  "CELLSCRIBE_OIDC_CLIENT_SECRET",
  "CELLSCRIBE_SESSION_SECRET",
] as const;

type Environment = Readonly<Record<string, string | undefined>>;

export function startRefusal(environment: Environment): string | null {
  if (SOURCE_KEYS.some((key) => sourceOf(key) === "http")) return null;
  const present = LIVE_SETTINGS.filter((name) => environment[name]?.trim());
  if (present.length === 0) return null;
  return `A mock build of CellScribe refuses to start with ${present.join(" and ")} set. Unset it, or build with NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE=live.`;
}
// The build-time data source (06 §7): mock or http per source, the aliases that swap a mock for its twin, and the mock build's start check.

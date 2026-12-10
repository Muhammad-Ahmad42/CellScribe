import { ANALYSIS_PAGES } from "./nav/analysis-pages";
import { EMAIL_AGENT_PAGES } from "./nav/email-agent-pages";
import { ENGINEER_PAGES } from "./nav/engineer-pages";
import type { AreaId, PageSpec, SettingsGroup } from "./nav/nav-types";
import { ORGANISATION_PAGES } from "./nav/organisation-pages";
import { SETTINGS_PAGES } from "./nav/settings-pages";
import { SIGN_IN_PAGES } from "./nav/sign-in-pages";
import { TEAM_PAGES } from "./nav/team-pages";

export * from "./nav/nav-types";

const PAGES = {
  ...SIGN_IN_PAGES,
  ...ENGINEER_PAGES,
  ...ANALYSIS_PAGES,
  ...EMAIL_AGENT_PAGES,
  ...TEAM_PAGES,
  ...SETTINGS_PAGES,
  ...ORGANISATION_PAGES,
};

export type NavId = keyof typeof PAGES;
export type NavTitleKey = `nav.${NavId}`;
export type AreaTitleKey = `titles.areas.${AreaId}`;
export type SettingsTitleKey = `titles.settings.${SettingsGroup}`;
export type HelpKey = `help.${NavId}`;

export interface NavEntry extends Omit<PageSpec, "crumbs"> {
  id: NavId;
  title: NavTitleKey;
  crumbs?: readonly NavId[];
  help?: HelpKey;
}

export const isFramed = ({ scope }: Pick<PageSpec, "scope">) =>
  scope === "workspace" || scope === "organisation" || scope === "account";

export const NAV_IDS = Object.keys(PAGES).filter(isNavId);

export function isNavId(value: string): value is NavId {
  return Object.hasOwn(PAGES, value);
}

function toNavIds(owner: NavId, ids: readonly string[]): readonly NavId[] {
  const unknown = ids.filter((id) => !isNavId(id));
  if (unknown.length) {
    throw new Error(`${owner} names unknown crumbs: ${unknown.join(", ")}`);
  }
  return ids.filter(isNavId);
}

function toEntry(id: NavId): NavEntry {
  const { crumbs, ...spec }: PageSpec = PAGES[id];
  const titled: NavEntry = { ...spec, id, title: `nav.${id}` };
  const entry: NavEntry = isFramed(spec)
    ? { ...titled, help: `help.${id}` }
    : titled;
  return crumbs ? { ...entry, crumbs: toNavIds(id, crumbs) } : entry;
}

export const NAV_ENTRY_LIST: readonly NavEntry[] = NAV_IDS.map(toEntry);

export function navEntry(id: NavId): NavEntry {
  const entry = NAV_ENTRY_LIST.find((each) => each.id === id);
  if (!entry) throw new Error(`No navigation entry ${id}`);
  return entry;
}

function settingsInOrder(groups: readonly SettingsGroup[]): readonly NavId[] {
  const rank = (entry: NavEntry) =>
    entry.settings ? groups.indexOf(entry.settings.group) : groups.length;
  return NAV_ENTRY_LIST.filter((entry) => entry.settings)
    .toSorted(
      (a, b) =>
        rank(a) - rank(b) ||
        (a.settings?.order ?? 0) - (b.settings?.order ?? 0),
    )
    .map((entry) => entry.id);
}

export const SETTINGS_ORDER = settingsInOrder([
  "workspace",
  "organisation",
  "account",
]);

export const SETTINGS_LANDING = settingsInOrder([
  "workspace",
  "account",
  "organisation",
]);

export interface AreaDef {
  title: AreaTitleKey;
  opens: readonly NavId[];
}

const area = (id: AreaId, ...opens: NavId[]): AreaDef => ({
  title: `titles.areas.${id}`,
  opens,
});

export const AREAS: Readonly<Record<AreaId, AreaDef>> = {
  home: area("home", "home.overview"),
  worklist: area("worklist", "worklist.issues"),
  networkHealth: area("networkHealth", "network.health"),
  analyses: area("analyses", "analyses.list"),
  approvals: area("approvals", "approvals.queue"),
  emailAgent: area(
    "emailAgent",
    "emailAgent.overview",
    "emailAgent.complaints",
    "emailAgent.emails",
    "emailAgent.jobs",
    "emailAgent.replies",
    "emailAgent.quarantine",
  ),
  reports: area("reports", "reports.list"),
  changes: area("changes", "changes.list"),
  energySavings: area("energySavings", "changes.energySavings"),
  ask: area("ask", "ask.questions"),
  knowledgeBase: area("knowledgeBase", "knowledge.documents"),
  fieldVisits: area("fieldVisits", "field.visits"),
  managerPages: area("managerPages", "manager.overview"),
  settings: area("settings", ...SETTINGS_LANDING),
};

export const NAV_REDIRECTS = [
  { path: "/", to: "start" },
  { path: "/w/[workspaceId]/settings", to: "settings" },
  { path: "/org/[organisationId]", to: "settings" },
  { path: "/account", to: "settings" },
] as const satisfies readonly { path: string; to: AreaId | "start" }[];

export const NOT_FOUND_ROUTES = [
  "/w/[workspaceId]/[...rest]",
  "/org/[organisationId]/[...rest]",
  "/account/[...rest]",
] as const;
// The one list of routes (06 §3.2): 74 entries from 06b, the settings menu's order, each area's landing order, redirects and A9.

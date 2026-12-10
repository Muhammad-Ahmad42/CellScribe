import type { Capability } from "../capabilities";
import type { FlagName } from "../flags";

export type NavScope =
  "public" | "setup" | "account" | "organisation" | "workspace";

export const AREA_IDS = [
  "home",
  "worklist",
  "networkHealth",
  "analyses",
  "approvals",
  "emailAgent",
  "reports",
  "changes",
  "energySavings",
  "ask",
  "knowledgeBase",
  "fieldVisits",
  "managerPages",
  "settings",
] as const;

export type AreaId = (typeof AREA_IDS)[number];

export const RAIL_GROUPS = [
  "overview",
  "work",
  "assist",
  "field",
  "foot",
] as const;

export type RailGroup = (typeof RAIL_GROUPS)[number];

export type RailIcon =
  | "house"
  | "list"
  | "layout-grid"
  | "activity"
  | "square-check"
  | "mail"
  | "file-text"
  | "arrow-left-right"
  | "message-square"
  | "book-open"
  | "map-pin"
  | "calendar-clock"
  | "users"
  | "sliders-horizontal";

export type CountSlot = "approvals";

export const SETTINGS_GROUPS = [
  "workspace",
  "organisation",
  "account",
] as const;

export type SettingsGroup = (typeof SETTINGS_GROUPS)[number];

export type EntryCapability = Capability | { anyOf: readonly Capability[] };

export type RoutePattern = `/${string}`;

export interface RailPlace {
  group: RailGroup;
  order: number;
  icon: RailIcon;
  count?: CountSlot;
}

export interface SettingsPlace {
  group: SettingsGroup;
  order: number;
  search?: Readonly<Record<string, string>>;
}

export interface PageSpec {
  path: RoutePattern;
  scope: NavScope;
  area: AreaId | null;
  crumbs?: readonly string[];
  capability?: EntryCapability;
  flag?: FlagName;
  rail?: RailPlace;
  bottomBar?: number;
  settings?: SettingsPlace;
  query?: readonly string[];
}
// The shapes of the navigation config (06 §3.2): scopes, areas, rail groups and icons, settings groups and one page's spec.

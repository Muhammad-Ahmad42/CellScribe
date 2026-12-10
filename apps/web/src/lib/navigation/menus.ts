import {
  type AreaId,
  AREAS,
  type AreaTitleKey,
  NAV_ENTRY_LIST,
  type NavEntry,
  navEntry,
  RAIL_GROUPS,
  type RailPlace,
  SETTINGS_GROUPS,
  SETTINGS_ORDER,
  type SettingsGroup,
  type SettingsTitleKey,
} from "@/config/navigation";

import { firstAllowed, type NavigationAccess, routeAccess } from "./access";

export interface AreaItem {
  area: AreaId;
  title: AreaTitleKey;
  target: NavEntry;
  rail: RailPlace;
  bottomBar?: number;
}

export interface SettingsMenuGroup {
  group: SettingsGroup;
  title: SettingsTitleKey;
  entries: readonly NavEntry[];
}

const rank = ({ rail }: AreaItem) =>
  RAIL_GROUPS.indexOf(rail.group) * 100 + rail.order;

function areaItem(entry: NavEntry, access: NavigationAccess): AreaItem[] {
  if (!entry.rail || !entry.area) return [];
  const target = firstAllowed(entry.area, access);
  if (!target) return [];
  const item: AreaItem = {
    area: entry.area,
    title: AREAS[entry.area].title,
    target,
    rail: entry.rail,
  };
  return [entry.bottomBar ? { ...item, bottomBar: entry.bottomBar } : item];
}

export function railItems(access: NavigationAccess): readonly AreaItem[] {
  return NAV_ENTRY_LIST.flatMap((entry) => areaItem(entry, access)).toSorted(
    (a, b) => rank(a) - rank(b),
  );
}

export function bottomBarItems(access: NavigationAccess): readonly AreaItem[] {
  return railItems(access)
    .filter((item) => item.bottomBar)
    .toSorted((a, b) => (a.bottomBar ?? 0) - (b.bottomBar ?? 0));
}

export function sheetItems(
  access: NavigationAccess,
  form: "menu" | "more" = "menu",
): readonly AreaItem[] {
  const items = railItems(access);
  return form === "more" ? items.filter((item) => !item.bottomBar) : items;
}

export function settingsGroups(
  access: NavigationAccess,
): readonly SettingsMenuGroup[] {
  const allowed = SETTINGS_ORDER.map(navEntry).filter(
    (entry) => routeAccess(entry, access) === "allowed",
  );
  return SETTINGS_GROUPS.map((group) => ({
    group,
    title: `titles.settings.${group}` as const,
    entries: allowed.filter((entry) => entry.settings?.group === group),
  })).filter(({ entries }) => entries.length > 0);
}
// The frame's menus from the config (C1 §4.1, §4.4, §10): rail, bottom bar, sheet and settings groups, hiding what access forbids.

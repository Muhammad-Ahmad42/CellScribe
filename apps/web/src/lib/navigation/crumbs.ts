import {
  AREAS,
  type AreaTitleKey,
  type NavEntry,
  type NavId,
  navEntry,
  type NavTitleKey,
} from "@/config/navigation";

import { firstAllowed, type NavigationAccess } from "./access";
import { type RouteParams, tryHrefFor } from "./href";

export interface CrumbSpec {
  entry: NavEntry;
  title: NavTitleKey | AreaTitleKey;
  landing: boolean;
}

export function crumbsFor(id: NavId): readonly CrumbSpec[] {
  return (navEntry(id).crumbs ?? []).map((crumbId) => {
    const entry = navEntry(crumbId);
    const area = entry.rail ? entry.area : null;
    return area
      ? { entry, title: AREAS[area].title, landing: true }
      : { entry, title: entry.title, landing: false };
  });
}

export function crumbHref(
  crumb: CrumbSpec,
  params: RouteParams,
  access: NavigationAccess,
): string | null {
  const area = crumb.landing ? crumb.entry.area : null;
  const target = area ? firstAllowed(area, access) : crumb.entry;
  return target ? tryHrefFor(target.id, params) : null;
}
// A page's breadcrumbs from its entry (06 §3.2): an area's landing reads as the area and opens its first allowed page.

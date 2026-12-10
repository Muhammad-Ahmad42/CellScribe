import {
  type AreaId,
  NAV_ENTRY_LIST,
  type NavEntry,
} from "@/config/navigation";

import { type NavigationAccess, routeAccess } from "./access";

export interface PathMatch {
  entry: NavEntry;
  params: Readonly<Record<string, string>>;
}

const isParam = (segment: string) => /^\[[a-zA-Z]+\]$/.test(segment);
const split = (path: string) => path.split("/").filter(Boolean);

const PATTERNS = NAV_ENTRY_LIST.map((entry) => ({
  entry,
  segments: split(entry.path),
}));

function decode(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

function paramsOf(
  segments: readonly string[],
  parts: readonly string[],
): Record<string, string> | null {
  if (segments.length !== parts.length) return null;
  const params: Record<string, string> = {};
  for (const [index, segment] of segments.entries()) {
    const part = parts[index] ?? "";
    if (isParam(segment)) params[segment.slice(1, -1)] = decode(part);
    else if (segment !== part) return null;
  }
  return params;
}

function specificity(a: readonly string[], b: readonly string[]): number {
  for (const [index, segment] of a.entries()) {
    const other = b[index] ?? "";
    if (isParam(segment) !== isParam(other)) return isParam(segment) ? 1 : -1;
  }
  return 0;
}

export function matchPath(pathname: string): PathMatch | null {
  const parts = split(pathname.split(/[?#]/)[0] ?? "");
  const found = PATTERNS.flatMap(({ entry, segments }) => {
    const params = paramsOf(segments, parts);
    return params ? [{ entry, segments, params }] : [];
  }).toSorted((a, b) => specificity(a.segments, b.segments));
  const best = found[0];
  return best ? { entry: best.entry, params: best.params } : null;
}

export function entryForPath(pathname: string): NavEntry | null {
  return matchPath(pathname)?.entry ?? null;
}

export function currentArea(
  pathname: string,
  access?: NavigationAccess,
): AreaId | null {
  const entry = entryForPath(pathname);
  if (!entry) return null;
  if (access && routeAccess(entry, access) !== "allowed") return null;
  return entry.area;
}
// Finds the navigation entry for an address, a static segment beating a param as Next.js does, and the rail area it marks current.

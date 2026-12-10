import { isNavId, type NavEntry, navEntry } from "@/config/navigation";

import { type SearchParams, tryHrefFor } from "./href";
import { isSafePath } from "./safe-path";

export interface LinkTarget {
  nav_id: string;
  params: Readonly<Record<string, string>>;
  query?: Readonly<Record<string, string>>;
}

function opensHere(
  entry: NavEntry,
  target: LinkTarget,
  workspaceId: string | null,
): boolean {
  if (entry.scope === "account") return true;
  if (entry.scope !== "workspace" || workspaceId === null) return false;
  return target.params.workspaceId === workspaceId;
}

function listedQuery(entry: NavEntry, query: LinkTarget["query"]) {
  const keys = new Set(entry.query ?? []);
  const kept = Object.entries(query ?? {}).filter(([key]) => keys.has(key));
  return Object.fromEntries(kept) satisfies SearchParams;
}

export function targetHref(
  target: LinkTarget,
  workspaceId: string | null,
): string | null {
  if (!isNavId(target.nav_id)) return null;
  const entry = navEntry(target.nav_id);
  if (!opensHere(entry, target, workspaceId)) return null;
  const href = tryHrefFor(
    entry.id,
    target.params,
    listedQuery(entry, target.query),
  );
  return href !== null && isSafePath(href) ? href : null;
}
// A link from data the API sends (O3): only a page of the current workspace or of the account, with only its entry's listed query keys.

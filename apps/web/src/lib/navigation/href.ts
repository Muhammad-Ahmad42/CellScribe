import { type NavId, navEntry } from "@/config/navigation";

export type RouteParams = Readonly<
  Record<string, string | string[] | undefined>
>;
export type SearchParams = Readonly<Record<string, string>>;

const PARAM = /\[([a-zA-Z]+)\]/g;

export const START_PATH = "/";

export function paramNames(id: NavId): string[] {
  return [...navEntry(id).path.matchAll(PARAM)].flatMap((match) =>
    match[1] ? [match[1]] : [],
  );
}

function single(value: RouteParams[string]): string | undefined {
  return Array.isArray(value) ? undefined : value;
}

export function tryHrefFor(
  id: NavId,
  params: RouteParams = {},
  search: SearchParams = {},
): string | null {
  let missing = false;
  const path = navEntry(id).path.replace(PARAM, (_, name: string) => {
    const value = single(params[name]);
    if (!value) missing = true;
    return value ? encodeURIComponent(value) : "";
  });
  if (missing) return null;
  const query = new URLSearchParams(search).toString();
  return query ? `${path}?${query}` : path;
}

export function hrefFor(
  id: NavId,
  params: RouteParams = {},
  search: SearchParams = {},
): string {
  const href = tryHrefFor(id, params, search);
  if (href === null) {
    throw new Error(`hrefFor ${id} needs ${paramNames(id).join(", ")}`);
  }
  return href;
}
// Builds a page's address from its navigation entry and params (06 §3.2, 06d L11), so no internal path is typed by hand.

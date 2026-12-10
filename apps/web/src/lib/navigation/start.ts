import type { Me, MeWorkspace } from "@/lib/session";

import { hrefFor } from "./href";
import { isSafePath } from "./safe-path";

export const LAST_WORKSPACE_COOKIE = "cellscribe-last-workspace";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

export type StartTarget =
  { kind: "open"; href: string } | { kind: "noMembership" };

export function lastWorkspaceFrom(cookie: string): string | null {
  const prefix = `${LAST_WORKSPACE_COOKIE}=`;
  const found = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (!found) return null;
  try {
    return decodeURIComponent(found.slice(prefix.length)) || null;
  } catch {
    return null;
  }
}

export function lastWorkspaceCookie(
  workspaceId: string,
  protocol: string = window.location.protocol,
): string {
  const value = encodeURIComponent(workspaceId);
  const secure = protocol === "https:" ? "; Secure" : "";
  return `${LAST_WORKSPACE_COOKIE}=${value}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`;
}

export function startHrefOf(
  workspace: Pick<MeWorkspace, "id" | "start_route">,
): string {
  return isSafePath(workspace.start_route)
    ? workspace.start_route
    : hrefFor("home.overview", { workspaceId: workspace.id });
}

export function pickWorkspace(
  me: Me | null,
  pageId: string | null,
  lastId: string | null,
): MeWorkspace | null {
  if (!me) return null;
  const find = (id: string | null) =>
    id === null ? undefined : me.workspaces.find((each) => each.id === id);
  return find(pageId) ?? find(lastId) ?? me.workspaces[0] ?? null;
}

export function startTarget(
  me: Me,
  lastWorkspaceId: string | null,
): StartTarget {
  const workspace = pickWorkspace(me, null, lastWorkspaceId);
  if (workspace) return { kind: "open", href: startHrefOf(workspace) };
  const administered = me.organisations.find(({ is_admin }) => is_admin);
  if (!administered) return { kind: "noMembership" };
  const href = hrefFor("onboarding.welcome", {
    organisationId: administered.id,
  });
  return { kind: "open", href };
}
// Where "/" leads (06 §3.3): the last-workspace cookie, a workspace's safe start route, the one workspace pick, B1 or A8.

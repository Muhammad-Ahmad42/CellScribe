import { dropAllDrafts } from "@/lib/drafts";
import { lastWorkspaceCookie } from "@/lib/navigation";

export function openWorkspace(workspaceId: string, href: string): void {
  dropAllDrafts();
  document.cookie = lastWorkspaceCookie(workspaceId);
  window.location.assign(href);
}
// O1's way out (06 §3.3): clears drafts (0009 C14), writes the last-workspace cookie, then loads the start route as a new document.

import { z } from "zod";

import { readMeta, writeMeta, type Repositories } from "@/lib/db";

import * as api from "../services/field-sync.http";
import type { AssignedVisit } from "../services/notify.device";
import { engineContext } from "./context";

export const CURSOR_KEY = "visits_cursor";
export const DOWNLOADED_KEY = "visits_downloaded_at";
const MAX_PAGES = 20;

const headSchema = z.object({
  id: z.string(),
  state: z.string().optional(),
  reason: z.string().catch(""),
  site: z.object({ code: z.string() }).catch({ code: "" }),
});

async function finishPending(repos: Repositories, visitId: string) {
  const items = await repos.outbox.where("ref_id", visitId);
  return items.some(
    (item) => item.kind === "visit_finish" && item.state !== "done",
  );
}

async function keep(
  repos: Repositories,
  visit: { id: string },
  at: string,
): Promise<AssignedVisit | null> {
  const head = headSchema.parse(visit);
  const known = await repos.visits.get(head.id);
  if (known && (await finishPending(repos, head.id))) return null;
  await repos.visits.put({
    id: head.id,
    state: head.state ?? "assigned",
    downloaded_at: at,
    data: visit,
  });
  return known
    ? null
    : { id: head.id, site: head.site.code, reason: head.reason };
}

export type Download = { fresh: AssignedVisit[]; firstDownload: boolean };

export async function downloadVisits(
  repos: Repositories,
  workspaceId: string,
): Promise<Download> {
  const since = await readMeta(repos, CURSOR_KEY);
  const at = engineContext().now().toISOString();
  const fresh: AssignedVisit[] = [];
  let cursor: string | null = null;
  for (let count = 0; count < MAX_PAGES; count += 1) {
    const page = await api.listAssignedVisits(workspaceId, since, cursor);
    for (const visit of page.data) {
      const added = await keep(repos, visit, at);
      if (added) fresh.push(added);
    }
    for (const id of page.removed) await repos.visits.remove(id);
    if (page.sync_cursor) await writeMeta(repos, CURSOR_KEY, page.sync_cursor);
    if (!page.next_cursor || page.next_cursor === cursor) break;
    cursor = page.next_cursor;
  }
  await writeMeta(repos, DOWNLOADED_KEY, at);
  return { fresh, firstDownload: since === null };
}
// Downloads the visits assigned to this phone since the sync cursor, by page, without the removed; a pending finish stays.

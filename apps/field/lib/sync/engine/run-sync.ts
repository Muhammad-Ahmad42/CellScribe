import {
  openDb,
  readMeta,
  removeSession,
  writeMeta,
  type Repositories,
} from "@/lib/db";
import { OFFLINE_TYPE, toAppError, type AppError } from "@/lib/http/problem";

import { readConnection, type Connection } from "../services/network.device";
import { noticeVisitsAssigned } from "../services/notify.device";
import { engineContext, requireWorkspace } from "./context";
import { downloadVisits } from "./download";
import { processDue } from "./process";

export const LAST_SYNCED_KEY = "last_synced_at";
export const WIFI_ONLY_KEY = "wifi_only";
const KEEP_MS = 7 * 24 * 3600 * 1000;

export type SyncOptions = { download: boolean; uploads: boolean };
export type SyncReport = {
  connection: Connection;
  problem: AppError | null;
  uploaded: boolean;
};

const OFFLINE: AppError = {
  type: OFFLINE_TYPE,
  title: "No connection",
  status: 0,
};

async function prune(repos: Repositories): Promise<void> {
  const cutoff = engineContext().now().getTime() - KEEP_MS;
  const old = (when: string | null) =>
    when !== null && Date.parse(when) < cutoff;
  for (const session of await repos.sessions.where("state", "synced"))
    if (old(session.synced_at)) await removeSession(repos, session.id);
  for (const item of await repos.outbox.where("state", "done"))
    if (old(item.done_at)) await repos.outbox.remove(item.id);
}

export async function uploadsAllowed(
  repos: Repositories,
  connection: Connection,
): Promise<boolean> {
  if (connection === "none") return false;
  const wifiOnly = (await readMeta(repos, WIFI_ONLY_KEY)) === "true";
  return !wifiOnly || connection === "wifi";
}

async function run(options: SyncOptions): Promise<SyncReport> {
  const connection = await readConnection();
  if (connection === "none")
    return { connection, problem: OFFLINE, uploaded: false };
  const repos = await openDb();
  const workspaceId = requireWorkspace();
  if (options.download) {
    const download = await downloadVisits(repos, workspaceId);
    if (!download.firstDownload) await noticeVisitsAssigned(download.fresh);
  }
  const uploaded = options.uploads && (await uploadsAllowed(repos, connection));
  const problem = uploaded ? await processDue(repos, workspaceId) : null;
  if (!problem)
    await writeMeta(
      repos,
      LAST_SYNCED_KEY,
      engineContext().now().toISOString(),
    );
  await prune(repos);
  return { connection, problem, uploaded };
}

let running: Promise<SyncReport> | null = null;

export function runSyncOnce(options: SyncOptions): Promise<SyncReport> {
  running ??= run(options)
    .catch((error: unknown) => ({
      connection: "none" as Connection,
      problem: toAppError(error),
      uploaded: false,
    }))
    .finally(() => {
      running = null;
    });
  return running;
}
// One sync at a time: download visits, upload what is due unless Wi-Fi only holds it, and prune synced sessions after 7 days.

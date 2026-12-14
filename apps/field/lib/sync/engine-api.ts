import { ProblemError } from "@/lib/http/problem";

import { CURSOR_KEY, DOWNLOADED_KEY } from "./engine/download";
import { runSyncOnce } from "./engine/run-sync";

export const VISIT_META = { cursor: CURSOR_KEY, downloadedAt: DOWNLOADED_KEY };

export async function downloadVisitsNow(): Promise<void> {
  const report = await runSyncOnce({ download: true, uploads: false });
  if (report.problem) throw new ProblemError(report.problem);
}

export async function uploadNow(): Promise<void> {
  const report = await runSyncOnce({ download: false, uploads: true });
  if (report.problem) throw new ProblemError(report.problem);
}
// The sync engine's calls for feature services: download the assigned visits now, or upload what waits now, and the visit settings' keys.

import { openDb, readMeta, type VisitRow } from "@/lib/db";
import { downloadVisitsNow, VISIT_META } from "@/lib/sync/engine-api";

import { toPhoneVisit } from "../lib/from-contract";
import type { DownloadStep, TodayVisits, Visit } from "../schemas/visit";

const parse = (row: VisitRow): Visit | null => toPhoneVisit(row.data);

const byDue = (left: Visit, right: Visit) =>
  left.due_at.localeCompare(right.due_at);

export async function readToday(): Promise<TodayVisits> {
  const repos = await openDb();
  const visits = (await repos.visits.all())
    .map(parse)
    .filter((visit): visit is Visit => visit !== null)
    .sort(byDue);
  const downloadedAt = await readMeta(repos, VISIT_META.downloadedAt);
  const cursor = await readMeta(repos, VISIT_META.cursor);
  return {
    as_of: new Date().toISOString(),
    visits,
    download: {
      cursor: cursor ?? downloadedAt,
      last_download_at: downloadedAt,
    },
  };
}

export async function downloadStep(step: DownloadStep): Promise<TodayVisits> {
  if (step === "visits") await downloadVisitsNow();
  return readToday();
}

export async function readVisit(visitId: string): Promise<Visit | null> {
  const row = await (await openDb()).visits.get(visitId);
  return row ? parse(row) : null;
}

export async function finishVisit(
  visitId: string,
  finishedAt: string,
): Promise<Visit | null> {
  const repos = await openDb();
  const row = await repos.visits.get(visitId);
  const visit = row ? parse(row) : null;
  if (!row || !visit) return null;
  const done: Visit = {
    ...visit,
    state: "done",
    finished_at: finishedAt,
    allowed_actions: [],
  };
  await repos.visits.put({ ...row, state: "done", data: done });
  return done;
}
// K2 and K3's visits on the phone's store: today's visits by due time, the first download through the engine, one visit, its finish.

import type { OutboxItem, Repositories } from "@/lib/db";
import { OFFLINE_TYPE, toAppError, type AppError } from "@/lib/http/problem";

import { isDue, nextTryAt } from "./backoff";
import { engineContext } from "./context";
import { BatchError, uploadFinish, uploadSession } from "./upload";

export type Verdict = "stop" | "retry" | "failed";

const STOPS = new Set([401, 403, 426, 429]);

export function verdictOf(problem: AppError): Verdict {
  if (problem.type === OFFLINE_TYPE || STOPS.has(problem.status)) return "stop";
  if (problem.status === 0 || problem.status >= 500 || problem.status === 409)
    return "retry";
  return "failed";
}

function failedItem(item: OutboxItem, error: unknown): OutboxItem {
  const problem = toAppError(error);
  const range = error instanceof BatchError ? error.range : null;
  return {
    ...item,
    state: "failed",
    failure: {
      status: problem.status,
      detail: problem.detail ?? problem.title,
      trace_id: problem.trace_id ?? "",
      failed_at: engineContext().now().toISOString(),
      stage: item.kind === "visit_finish" ? "done" : item.stage,
      from: range?.from ?? null,
      to: range?.to ?? null,
    },
  };
}

function retryLater(item: OutboxItem): OutboxItem {
  const { now, random } = engineContext();
  const attempts = item.attempts + 1;
  return {
    ...item,
    attempts,
    next_try_at: nextTryAt(attempts, now(), random()),
  };
}

export async function processItem(
  repos: Repositories,
  workspaceId: string,
  item: OutboxItem,
): Promise<AppError | null> {
  try {
    const done =
      item.kind === "session"
        ? await uploadSession(repos, workspaceId, item)
        : await uploadFinish(workspaceId, item);
    await repos.outbox.put({ ...done, failure: null });
    return null;
  } catch (error) {
    const problem = toAppError(error);
    const verdict = verdictOf(problem);
    const latest = (await repos.outbox.get(item.id)) ?? item;
    if (verdict === "stop") return problem;
    await repos.outbox.put(
      verdict === "failed" ? failedItem(latest, error) : retryLater(latest),
    );
    return null;
  }
}

export async function processDue(
  repos: Repositories,
  workspaceId: string,
): Promise<AppError | null> {
  const now = engineContext().now();
  const queued = await repos.outbox.where("state", "queued");
  for (const item of queued.filter((entry) => isDue(entry.next_try_at, now))) {
    const stop = await processItem(repos, workspaceId, item);
    if (stop) return stop;
  }
  return null;
}
// Runs the due outbox items in order: a 4xx marks one failed with its reason, a 5xx backs off, and offline, 401, 403, 426 and 429 stop.

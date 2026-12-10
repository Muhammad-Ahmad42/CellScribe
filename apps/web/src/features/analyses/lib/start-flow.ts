import { type AppError, errorCause } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { RunsStarted } from "../schemas/run-command-schema";
import {
  FIELD_OF_PATH,
  type StartField,
  type StartValues,
  toRunRequest,
} from "../schemas/start-analysis-schema";
import {
  startAnalysis,
  type StartAnalysisStore,
} from "../store/start-analysis-store";
import type { StartWords } from "./start-words";

export interface StartContext {
  workspaceId: string;
  store: StartAnalysisStore;
  words: StartWords;
  excluded: readonly number[];
  setBusy(busy: boolean): void;
  setBanner(message: string | null): void;
  toast(message: string, retryAfter?: number): void;
  setError(field: StartField, message: string): void;
  focus(field: StartField): void;
  leave(href: string, toast?: string): void;
}

function placeFields(context: StartContext, error: AppError): boolean {
  const placed = Object.entries(error.fields).flatMap(([path, messages]) => {
    const field = FIELD_OF_PATH[path];
    const message = messages[0];
    if (!field || !message) return [];
    context.setError(field, message);
    return [field];
  });
  if (placed[0]) context.focus(placed[0]);
  return placed.length > 0;
}

function showFailure(context: StartContext, error: AppError) {
  const { words } = context;
  if (placeFields(context, error)) return;
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    return context.toast(fillTemplate(words.rateLimited, { seconds }), seconds);
  }
  const timedOut = errorCause(error) === "timeout";
  context.setBanner(timedOut ? words.timeout : words.failed);
}

function leaveFor(context: StartContext, started: RunsStarted) {
  const { workspaceId, words } = context;
  const [only, ...more] = started.runs;
  if (only && more.length === 0) {
    const runId = only.id;
    return context.leave(hrefFor("analyses.progress", { workspaceId, runId }));
  }
  const list = hrefFor("analyses.list", { workspaceId }, { trigger: "manual" });
  const count = started.runs.length;
  context.leave(list, fillTemplate(words.started, { count }));
}

export async function runStart(context: StartContext, values: StartValues) {
  const { store, workspaceId, excluded } = context;
  context.setBanner(null);
  context.setBusy(true);
  const request = toRunRequest(values, excluded);
  const outcome = await startAnalysis(store, workspaceId, request);
  if (outcome.ok && outcome.data) return leaveFor(context, outcome.data);
  context.setBusy(false);
  if (!outcome.ok) showFailure(context, outcome.error);
}
// E2's start without React (E2 §7): POST under its key, busy until it has left; 422 fields under their fields, else a banner or a toast.

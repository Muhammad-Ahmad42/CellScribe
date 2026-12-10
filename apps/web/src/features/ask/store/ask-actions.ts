import { now } from "@/lib/clock";
import { type AppError, asAppError } from "@/lib/errors";

import { AI_BUDGET_USED } from "../lib/ask-problem-types";
import type { IssueCitation } from "../schemas/question";
import { notesService, questionsService } from "../services";
import {
  type AskStore,
  addEntry,
  dropEntry,
  entryByAnswer,
  entryOf,
  patchEntry,
} from "./ask-store";

export type AskOutcome =
  | { kind: "asked" | "paused" | "denied" | "failed" }
  | { kind: "refused"; message: string }
  | { kind: "limited"; error: AppError };

export type AddOutcome =
  { kind: "added" | "conflict" } | { kind: "failed"; error: AppError };

const stamp = () => new Date(now()).toISOString();
const reading = new Set<string>();

function settleFailure(
  store: AskStore,
  key: string,
  error: AppError,
): AskOutcome {
  if (error.kind === "validation") {
    dropEntry(store, key);
    return { kind: "refused", message: error.detail ?? error.title };
  }
  if (error.kind === "rate_limited") {
    dropEntry(store, key);
    return { kind: "limited", error };
  }
  if (error.type === AI_BUDGET_USED || error.kind === "permission") {
    dropEntry(store, key);
    const paused = error.type === AI_BUDGET_USED;
    store.setState(paused ? { paused } : { denied: error });
    return { kind: paused ? "paused" : "denied" };
  }
  patchEntry(store, key, { error, sending: false });
  return { kind: "failed" };
}

async function send(store: AskStore, workspaceId: string, key: string) {
  const entry = entryOf(store.getState(), key);
  if (!entry) return { kind: "failed" } as const;
  const body = { text: entry.text, issue_id: entry.issueId };
  try {
    const accepted = await questionsService.askQuestion(workspaceId, body, {
      idempotencyKey: crypto.randomUUID(),
    });
    patchEntry(store, key, { answer: accepted.answer, sending: false });
    return { kind: "asked" } as const;
  } catch (failure) {
    return settleFailure(store, key, asAppError(failure));
  }
}

export function askQuestion(
  store: AskStore,
  workspaceId: string,
  question: { text: string; issueId: string | null },
): Promise<AskOutcome> {
  const key = crypto.randomUUID();
  addEntry(store, {
    ...{ key, text: question.text, issueId: question.issueId },
    ...{ askedAt: stamp(), answer: null, error: null, sending: true },
    ...{ adding: false, added: null, conflict: false },
  });
  return send(store, workspaceId, key);
}

export function retryQuestion(
  store: AskStore,
  workspaceId: string,
  key: string,
): Promise<AskOutcome> {
  patchEntry(store, key, { answer: null, error: null, sending: true });
  store.setState({ currentKey: key });
  return send(store, workspaceId, key);
}

export async function refreshAnswer(
  store: AskStore,
  workspaceId: string,
  answerId: string,
) {
  const entry = entryByAnswer(store.getState(), answerId);
  if (!entry || reading.has(answerId)) return;
  reading.add(answerId);
  try {
    const answer = await questionsService.getAnswer(workspaceId, answerId);
    const held = entryByAnswer(store.getState(), answerId);
    if (held) patchEntry(store, held.key, { answer });
  } catch {
    return;
  } finally {
    reading.delete(answerId);
  }
}

export async function addAnswerToNote(
  store: AskStore,
  workspaceId: string,
  key: string,
  citation: IssueCitation,
): Promise<AddOutcome> {
  const answerId = entryOf(store.getState(), key)?.answer?.id;
  const note = citation.note;
  if (!answerId || !note) return { kind: "conflict" };
  patchEntry(store, key, { adding: true, conflict: false });
  try {
    await notesService.addAnswer(workspaceId, note.id, answerId, {
      idempotencyKey: crypto.randomUUID(),
      version: note.version,
    });
    const added = { cellName: citation.cell_name, at: stamp() };
    patchEntry(store, key, { adding: false, added });
    return { kind: "added" };
  } catch (failure) {
    const error = asAppError(failure);
    const conflict = error.status === 412 || error.kind === "conflict";
    patchEntry(store, key, { adding: false, conflict });
    return conflict ? { kind: "conflict" } : { kind: "failed", error };
  }
}
// D11's store actions (D11 §7): ask with a fresh key, retry, read the answer again on job.progress, and add a checked answer to a note.

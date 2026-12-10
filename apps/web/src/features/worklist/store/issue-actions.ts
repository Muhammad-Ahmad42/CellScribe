import type { ApprovalReasonCode, RejectValues } from "@/lib/approvals";
import type { ResourceStore, WriteOutcome } from "@/lib/store";

import type { BoundApproval } from "../lib/bound-approval";
import type {
  ApprovalDecision,
  CauseLabelRequest,
  Issue,
  Note,
} from "../lib/worklist-types";
import { issuesService, notesService } from "../services";

export function acceptCause(
  store: ResourceStore<Issue>,
  workspaceId: string,
  code: string,
): Promise<WriteOutcome<Issue>> {
  const issueId = store.getState().resource.data?.id ?? "";
  return store.getState().write(`accept:${code}`, async (options) => {
    const body = { cause_code: code, verdict: "accepted" as const };
    await issuesService.labelCause(workspaceId, issueId, body, options);
    return null;
  });
}

export function labelCause(
  store: ResourceStore<Issue>,
  workspaceId: string,
  body: CauseLabelRequest,
): Promise<WriteOutcome<Issue>> {
  const issueId = store.getState().resource.data?.id ?? "";
  return store.getState().write(
    `label:${body.cause_code}:${body.verdict}`,
    async (options) => {
      await issuesService.labelCause(workspaceId, issueId, body, options);
      return null;
    },
    { body },
  );
}

function decide(
  store: ResourceStore<Note>,
  workspaceId: string,
  approvalId: string,
  body: ApprovalDecision,
): Promise<WriteOutcome<Note>> {
  return store.getState().write(
    `decide:${approvalId}`,
    async (options) => {
      await notesService.decide(workspaceId, approvalId, body, options);
      return null;
    },
    { version: null, body },
  );
}

export function approveNote(
  store: ResourceStore<Note>,
  workspaceId: string,
  bound: BoundApproval,
) {
  return decide(store, workspaceId, bound.id, {
    decision: "approved",
    content_hash: bound.contentHash,
  });
}

export function rejectNote(
  store: ResourceStore<Note>,
  workspaceId: string,
  bound: BoundApproval,
  values: RejectValues,
) {
  return decide(store, workspaceId, bound.id, {
    decision: "rejected",
    content_hash: bound.contentHash,
    reason_code: values.reasonCode as ApprovalReasonCode,
    ...(values.note.trim() ? { note: values.note } : {}),
  });
}

function patchNote(
  store: ResourceStore<Note>,
  workspaceId: string,
  update: { text: string } | { action_ids: string[] },
  version: string | null,
): Promise<WriteOutcome<Note>> {
  const noteId = store.getState().resource.data?.id ?? "";
  return store
    .getState()
    .write(
      "text" in update ? "save" : "tick",
      (options) =>
        notesService.updateNote(workspaceId, noteId, update, options),
      { version, body: update },
    );
}

export function saveNoteText(
  store: ResourceStore<Note>,
  workspaceId: string,
  text: string,
  version: string | null,
) {
  return patchNote(store, workspaceId, { text }, version);
}

export function tickAction(
  store: ResourceStore<Note>,
  workspaceId: string,
  id: string,
  on: boolean,
) {
  const { data, version } = store.getState().resource;
  const action_ids = (data?.actions ?? [])
    .filter((item) => (item.id === id ? on : item.selected))
    .map((item) => item.id);
  return patchNote(store, workspaceId, { action_ids }, version);
}
// D4's writes (06 §6.4): accept a cause; decide on the approval and hash bound at press; edit with the pinned version; tick an action.

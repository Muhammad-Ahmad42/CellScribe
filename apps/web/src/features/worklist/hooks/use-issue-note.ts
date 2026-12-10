"use client";

import { useMemo } from "react";

import type { RejectValues } from "@/lib/approvals";
import { useLiveEvent } from "@/lib/realtime";
import { createVersionPin } from "@/lib/store";

import type { BoundApproval } from "../lib/bound-approval";
import type { Note } from "../lib/worklist-types";
import { createTurns } from "../lib/write-turns";
import {
  approveNote,
  rejectNote,
  saveNoteText,
  tickAction,
} from "../store/issue-actions";
import { createNoteStore } from "../store/issue-stores";
import { useWorklistResource } from "./use-worklist-resource";

export function useIssueNote(workspaceId: string, noteId: string | null) {
  const { resource, store, retry } = useWorklistResource(
    `worklist.note:${workspaceId}:${noteId ?? "none"}`,
    () => createNoteStore(workspaceId, noteId ?? ""),
    ["approval.requested", "reset"],
    noteId !== null,
  );
  const pin = useMemo(() => createVersionPin(store), [store]);
  useLiveEvent(
    ["approval.decided"],
    () => void store.getState().refresh(),
    resource.data?.approval?.id,
  );
  const writes = useMemo(() => {
    const take = createTurns();
    return {
      latest: (): Note | null => store.getState().resource.data,
      refresh: () => store.getState().refresh(),
      approve: (bound: BoundApproval) => approveNote(store, workspaceId, bound),
      reject: (bound: BoundApproval, values: RejectValues) =>
        rejectNote(store, workspaceId, bound, values),
      save: (text: string) =>
        take(() => saveNoteText(store, workspaceId, text, pin.version())),
      tick: (id: string, on: boolean) =>
        take(async () => {
          const from = store.getState().resource.version;
          const outcome = await tickAction(store, workspaceId, id, on);
          if (outcome.ok) pin.follow(from);
          return outcome;
        }),
    };
  }, [store, workspaceId, pin]);
  return { resource, retry, pin, ...writes };
}

export type IssueNoteRead = ReturnType<typeof useIssueNote>;
// D4's note (D4 §6, §9): its store and pinned version, refreshed by a live decision, and its writes; saves and ticks take turns.

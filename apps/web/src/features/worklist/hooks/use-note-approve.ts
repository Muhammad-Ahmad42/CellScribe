"use client";

import { useRef, useState } from "react";

import { useSessionActions } from "@/lib/session";

import { type BoundApproval, bindingState } from "../lib/bound-approval";
import type { IssueWords } from "../lib/issue-words";
import type { Issue } from "../lib/worklist-types";
import { useApproveToasts } from "./use-approve-toasts";
import type { IssueNoteRead } from "./use-issue-note";

export type NoteBanner = "decided" | "changed" | null;

type ApproveOptions = {
  workspaceId: string;
  issue: Issue;
  words: IssueWords;
  read: IssueNoteRead;
  onDecided: () => void;
  setBanner: (banner: NoteBanner) => void;
};

const RELOAD_ON: readonly string[] = ["conflict", "not_found", "permission"];

export function useNoteApprove(options: ApproveOptions) {
  const { read, onDecided, setBanner } = options;
  const toasts = useApproveToasts(options);
  const session = useSessionActions();
  const [approving, setApproving] = useState(false);
  const busy = useRef(false);
  const send = async (bound: BoundApproval) => {
    const outcome = await read.approve(bound);
    const error = outcome.ok ? null : outcome.error;
    if (!error || RELOAD_ON.includes(error.kind)) await read.refresh();
    if (error?.kind === "permission") void session.refresh();
    return error;
  };
  const run = async (bound: BoundApproval): Promise<void> => {
    if (busy.current) return;
    const state = bindingState(read.latest(), bound, "approve");
    if (state !== "current") return setBanner(state);
    busy.current = true;
    setBanner(null);
    setApproving(true);
    const error = await send(bound);
    busy.current = false;
    setApproving(false);
    if (!error) {
      onDecided();
      toasts.done();
    } else if (error.kind === "conflict") {
      setBanner(error.status === 409 ? "decided" : "changed");
    } else toasts.failed(error, () => void run(bound));
  };
  return { approving, approve: run };
}
// Approving the note (D4 §7): bound at press to the approval and hash seen, held until the reload, retried only while nothing changed.

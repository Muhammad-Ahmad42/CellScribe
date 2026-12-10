"use client";

import { useState } from "react";

import {
  fillWords,
  IDLE_REJECT,
  type RejectClose,
  rejectOutcome,
  type RejectStatus,
  type RejectValues,
  type RejectWords,
  useApprovalReasons,
  useRejectDraft,
} from "@/lib/approvals";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import { bindApproval, type BoundApproval } from "../lib/bound-approval";
import type { IssueNoteRead } from "./use-issue-note";
import type { NoteBanner } from "./use-note-approve";

type RejectOptions = {
  words: RejectWords;
  read: IssueNoteRead;
  onDecided: () => void;
  onLeft: () => void;
  setBanner: (banner: NoteBanner) => void;
};

function useDialogState() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [bound, setBound] = useState<BoundApproval | null>(null);
  const [status, setStatus] = useState<RejectStatus>(IDLE_REJECT);
  const start = (next: BoundApproval) => {
    setBound(next);
    setMounted(true);
    setOpen(true);
  };
  const stop = () => {
    setOpen(false);
    setStatus(IDLE_REJECT);
  };
  return { open, mounted, bound, setBound, status, setStatus, start, stop };
}

function useClosing({ words, onLeft, setBanner }: RejectOptions) {
  const { show } = useToast();
  const session = useSessionActions();
  const object = words.subjects.note.object;
  const capital = object.charAt(0).toLocaleUpperCase() + object.slice(1);
  return (close: RejectClose) => {
    onLeft();
    if (close === "decided") return setBanner("decided");
    if (close === "gone") {
      const message = fillWords(words.gone, { Object: capital });
      return void show({ tone: "status", message });
    }
    void session.refresh();
    const message = fillWords(words.forbidden, { object });
    return void show({ tone: "alert", message });
  };
}

export function useNoteReject(options: RejectOptions) {
  const { read, onDecided, onLeft, setBanner } = options;
  const dialog = useDialogState();
  const reasons = useApprovalReasons("note", dialog.open);
  const draft = useRejectDraft(dialog.bound?.id ?? null);
  const closing = useClosing(options);
  const finish = () => {
    draft.drop();
    dialog.stop();
  };
  const submit = async (values: RejectValues) => {
    if (!dialog.bound || dialog.status.kind === "sending") return;
    dialog.setStatus({ kind: "sending" });
    const outcome = await read.reject(dialog.bound, values);
    const result = outcome.ok ? null : rejectOutcome(outcome.error);
    if (!result || result.close) finish();
    if (!result || result.close || result.status.kind === "changed") {
      await read.refresh();
    }
    if (!result) return onDecided();
    if (result.close) return closing(result.close);
    if (result.status.kind === "changed") {
      dialog.setBound(bindApproval(read.latest()) ?? dialog.bound);
    }
    dialog.setStatus(result.status);
  };
  const show = () => {
    const bound = bindApproval(read.latest());
    setBanner(null);
    if (bound) dialog.start(bound);
  };
  const close = () => {
    dialog.stop();
    onLeft();
  };
  const { open, mounted, status } = dialog;
  return { open, mounted, status, reasons, draft, show, close, submit };
}
// Rejecting the note through O7 (O7 §7, §8): bound to the hash seen when it opens, moved on only after a 412 has been shown.

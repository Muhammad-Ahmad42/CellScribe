"use client";

import { createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import type { RejectWords } from "@/lib/approvals";
import { createChunk } from "@/lib/chunks";

import type { RejectSource } from "../hooks/use-page-reject";
import type { ReplyWords } from "../lib/reply-words";
import type { AgentRun } from "../schemas/agent-run-schema";
import type { RunRejectDialogProps } from "./run-reject-dialog";

const dialog = createChunk<RunRejectDialogProps>(
  async () => (await import("./run-reject-dialog")).RunRejectDialog,
);

type RunRejectHostProps = {
  open: boolean;
  run: AgentRun;
  replyWords: ReplyWords;
  reject: RejectWords;
  source: RejectSource;
  onClose: (decided: boolean) => void;
};

export function RunRejectHost(props: RunRejectHostProps) {
  const { open, run, replyWords, reject, source, onClose } = props;
  const view = useOpenedPart(dialog, {
    open,
    failed: reject.openFailed,
    onFailed: () => onClose(false),
  });
  if (!open || !view) return null;
  return createElement(view, { run, replyWords, reject, source, onClose });
}
// O7's host on F3 (F3 §9, B69): the dialog's code loaded on the first Reject, then opened over the page with the approval's source.

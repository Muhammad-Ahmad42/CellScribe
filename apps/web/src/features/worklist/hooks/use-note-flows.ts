"use client";

import { useRef, useState } from "react";

import type { RejectWords } from "@/lib/approvals";
import { useMe } from "@/lib/session";

import type { IssueWords } from "../lib/issue-words";
import type { Issue } from "../lib/worklist-types";
import { useIssueNote } from "./use-issue-note";
import { useLiveNoteAnnounce } from "./use-live-note-announce";
import { type NoteBanner, useNoteApprove } from "./use-note-approve";
import { useNoteEdit } from "./use-note-edit";
import { useNoteReject } from "./use-note-reject";
import { useNoteTicks } from "./use-note-ticks";

export type NoteFlowOptions = {
  workspaceId: string;
  issue: Issue;
  words: IssueWords;
  rejectWords: RejectWords;
  announce: (line: string) => void;
};

export function useNoteFlows(options: NoteFlowOptions) {
  const { workspaceId, issue, words, rejectWords, announce } = options;
  const decisionRef = useRef<HTMLParagraphElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const rejectButton = useRef<HTMLButtonElement>(null);
  const meId = useMe()?.user.id ?? null;
  const [banner, setBanner] = useState<NoteBanner>(null);
  const read = useIssueNote(workspaceId, issue.note_id);
  useLiveNoteAnnounce(read.resource.data, meId, words, announce);
  const onDecided = () =>
    requestAnimationFrame(() => decisionRef.current?.focus());
  const onLeft = () =>
    requestAnimationFrame(() =>
      (rejectButton.current ?? decisionRef.current)?.focus(),
    );
  const shared = { read, onDecided, setBanner };
  const approve = useNoteApprove({ ...shared, workspaceId, issue, words });
  const reject = useNoteReject({ ...shared, onLeft, words: rejectWords });
  const onStart = () => setBanner(null);
  const edit = useNoteEdit({ words, read, editButton, announce, onStart });
  const ticks = useNoteTicks({ words, read, announce });
  return {
    read,
    meId,
    banner,
    decisionRef,
    editButton,
    rejectButton,
    approve,
    reject,
    edit,
    ticks,
  };
}
// D4's note flows over one read (D4 §7): approve, reject, edit and tick, one banner that the next action clears, and the live decision.

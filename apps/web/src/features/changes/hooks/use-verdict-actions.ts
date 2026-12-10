"use client";

import { useState } from "react";

import type { AppError } from "@/lib/errors";
import { useToast } from "@/lib/toasts";

import { fill } from "../lib/verification-figures";
import type { VerificationWords } from "../lib/verification-words";
import {
  acceptVerdict,
  type ChangeStore,
  rerunVerdict,
  type VerificationStore,
} from "../store/change-detail-store";

type VerdictActionsInput = {
  workspaceId: string;
  changeId: string;
  summary: string;
  verificationId: string | null;
  changeStore: ChangeStore;
  verificationStore: VerificationStore | null;
  words: VerificationWords;
  announce: (line: string) => void;
};

type Busy = "accept" | "rerun" | null;

function useFailure(words: VerificationWords) {
  const { show } = useToast();
  const fail = (error: AppError, line: string, retry: () => void) => {
    if (error.kind === "rate_limited") {
      const seconds = error.retryAfter ?? 0;
      const message = fill(words.toasts.rateLimited, { seconds });
      return void show({ tone: "alert", message, retryAfter: seconds });
    }
    const action = { label: words.toasts.retry, onAct: retry };
    show({ tone: "alert", message: line, action });
  };
  return { show, fail };
}

function useAccept(input: VerdictActionsInput, setBusy: (busy: Busy) => void) {
  const { words, changeStore, verificationStore, verificationId } = input;
  const { show, fail } = useFailure(words);
  const [conflict, setConflict] = useState(false);
  const accept = async (): Promise<void> => {
    if (!verificationStore || !verificationId) return;
    setBusy("accept");
    const { workspaceId } = input;
    const outcome = await acceptVerdict(
      verificationStore,
      workspaceId,
      verificationId,
    );
    setBusy(null);
    void changeStore.getState().refresh();
    if (outcome.ok) {
      setConflict(false);
      input.announce(words.liveAccepted);
      const message = fill(words.toasts.accepted, { summary: input.summary });
      return void show({ tone: "status", message });
    }
    if (outcome.error.status !== 412) {
      return fail(
        outcome.error,
        words.toasts.acceptFailed,
        () => void accept(),
      );
    }
    setConflict(true);
    void verificationStore.getState().refresh();
  };
  return { accept, conflict };
}

function useRerun(input: VerdictActionsInput, setBusy: (busy: Busy) => void) {
  const { words } = input;
  const { show, fail } = useFailure(words);
  const rerun = async (): Promise<void> => {
    setBusy("rerun");
    const { changeStore, workspaceId, changeId } = input;
    const outcome = await rerunVerdict(changeStore, workspaceId, changeId);
    setBusy(null);
    if (outcome.ok) {
      return void show({ tone: "status", message: words.toasts.rerunStarted });
    }
    if (outcome.error.status === 409) {
      return void show({ tone: "alert", message: words.toasts.rerunRunning });
    }
    fail(outcome.error, words.toasts.rerunFailed, () => void rerun());
  };
  return rerun;
}

export function useVerdictActions(input: VerdictActionsInput) {
  const [busy, setBusy] = useState<Busy>(null);
  const { accept, conflict } = useAccept(input, setBusy);
  const rerun = useRerun(input, setBusy);
  return { accept, rerun, conflict, busy };
}
// D10's two writes (D10 §7): accept with If-Match and rerun, their toasts and live line, the 412 banner with a reload, 409 and 429.

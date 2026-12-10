"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import type { AppError } from "@/lib/errors";
import { hrefFor } from "@/lib/navigation";
import { useCan, useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import { heldFailure } from "../lib/held-failure-toast";
import { heldSuccess } from "../lib/held-success-toast";
import type { QuarantineWords } from "../lib/quarantine-words";
import { type HeldWrite, writeHeld } from "../store/quarantine-actions";
import type { HeldListStore } from "../store/quarantine-store";
import { focusHeld, neighbourOf } from "./held-focus";

export type HeldTarget = { id: string; address: string; canRelease: boolean };

type Source = {
  workspaceId: string;
  list: HeldListStore;
  words: QuarantineWords;
  onLeave: () => void;
  refresh: () => void;
};

function useRunLink(workspaceId: string) {
  const router = useRouter();
  const canOpen = useCan("agent_runs.read");
  return useCallback(
    (emailId: string) => {
      if (!canOpen) return null;
      const href = hrefFor("emailAgent.emailRun", { workspaceId, emailId });
      return () => router.push(href);
    },
    [canOpen, router, workspaceId],
  );
}

function useReportFailure(words: QuarantineWords, refresh: () => void) {
  const { show } = useToast();
  const session = useSessionActions();
  return useCallback(
    (action: HeldWrite, error: AppError, again: () => void) => {
      const failure = heldFailure(words.toasts, action, error, again);
      show(failure.toast);
      if (failure.reread) refresh();
      if (failure.session) void session.refresh();
    },
    [words, show, refresh, session],
  );
}

export function useHeldActions(source: Source) {
  const { workspaceId, list, words, onLeave, refresh } = source;
  const { show } = useToast();
  const runLink = useRunLink(workspaceId);
  const report = useReportFailure(words, refresh);
  const [pending, setPending] = useState<HeldWrite | null>(null);
  const [allowedAt, setAllowedAt] = useState<Readonly<Record<string, string>>>(
    {},
  );
  const perform = useCallback(
    async function run(action: HeldWrite, target: HeldTarget) {
      if (pending !== null) return;
      const items = list.getState().resource.data?.items ?? [];
      const neighbour = neighbourOf(items, target.id);
      setPending(action);
      const outcome = await writeHeld(list, workspaceId, target.id, action);
      setPending(null);
      if (!outcome.ok) {
        return report(action, outcome.error, () => void run(action, target));
      }
      const { id, canRelease } = target;
      const address = outcome.entry?.pattern ?? target.address;
      const at = outcome.entry?.added_at;
      if (at) setAllowedAt((held) => ({ ...held, [id]: at }));
      const release = () => void run("release", target);
      const offer = { address, canRelease, openRun: runLink(id), release };
      show(heldSuccess(words.toasts, action, offer));
      if (action === "allow") return;
      onLeave();
      focusHeld(neighbour);
    },
    [pending, list, workspaceId, words, show, report, runLink, onLeave],
  );
  return { pending, allowedAt, perform };
}
// F7's writes (F7 §7): one press, one key; success is a toast and focus on the next card, each failure the toast its status names.

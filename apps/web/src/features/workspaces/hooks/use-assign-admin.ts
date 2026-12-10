"use client";

import { useRef, useState } from "react";

import { useVerifyAgain } from "@/components/feedback/use-verify-again";
import { type AppError, errorCause, needsFreshCheck } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { useMe, useSessionActions } from "@/lib/session";
import { type ToastInput, useToast } from "@/lib/toasts";

import { openWorkspace } from "../lib/full-load";
import type { OrganisationWorkspacesWords } from "../lib/organisation-workspaces-words";
import type { WorkspaceRowView } from "../lib/workspace-row-view";
import {
  assignMeAdmin,
  type WorkspaceListStore,
} from "../store/organisation-workspaces-store";

type AssignWords = OrganisationWorkspacesWords["assign"];

function failureToast(
  error: AppError,
  words: AssignWords,
  workspace: string,
  retry: () => void,
): ToastInput {
  const fill = (template: string) => fillTemplate(template, { workspace });
  if (error.kind === "permission") {
    return { tone: "alert", message: fill(words.forbidden) };
  }
  if (error.kind === "conflict") {
    return { tone: "status", message: fill(words.conflict) };
  }
  const action = { label: words.retry, onAct: retry };
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    const message = fillTemplate(words.rateLimited, { seconds });
    return { tone: "alert", message, action, retryAfter: seconds };
  }
  const timedOut = errorCause(error) === "timeout";
  const message = fill(timedOut ? words.timeout : words.failed);
  return { tone: "alert", message, action };
}

function successToast(words: AssignWords, row: WorkspaceRowView): ToastInput {
  const open = () => openWorkspace(row.id, row.open.href);
  const message = fillTemplate(words.done, { workspace: row.name });
  return {
    tone: "status",
    message,
    action: { label: words.open, onAct: open },
  };
}

function focusOpen(workspaceId: string) {
  const shown = [
    ...document.querySelectorAll<HTMLElement>(
      `[data-open-for="${workspaceId}"]`,
    ),
  ].find((element) => element.offsetParent !== null);
  shown?.focus();
}

async function settle(
  outcome: { ok: true } | { ok: false; error: AppError },
  refresh: () => Promise<unknown>,
  store: WorkspaceListStore,
): Promise<boolean> {
  if (!outcome.ok && needsFreshCheck(outcome.error)) return true;
  const kind = outcome.ok ? null : outcome.error.kind;
  if (kind === null || kind === "permission") await refresh();
  if (kind === "conflict") await store.getState().refresh();
  return false;
}

export function useAssignAdmin(
  store: WorkspaceListStore,
  organisationId: string,
  words: AssignWords,
) {
  const me = useMe();
  const { refresh } = useSessionActions();
  const { show } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [mfa, setMfa] = useState(false);
  const running = useRef(false);
  const assign = async (row: WorkspaceRowView) => {
    if (running.current || !me) return;
    running.current = true;
    setBusyId(row.id);
    const outcome = await assignMeAdmin(
      store,
      organisationId,
      row.id,
      me.user.id,
    );
    const fresh = await settle(outcome, refresh, store);
    running.current = false;
    setBusyId(null);
    setMfa(fresh);
    if (outcome.ok) {
      show(successToast(words, row));
      requestAnimationFrame(() => focusOpen(row.id));
    } else if (!fresh) {
      const retry = () => void assign(row);
      show(failureToast(outcome.error, words, row.name, retry));
    }
  };
  const verify = useVerifyAgain();
  const start = (row: WorkspaceRowView) => void assign(row);
  return { busyId, mfa, verify, assign: start };
}
// "Add me as its admin" (I1 §6.1, §7): one request per click, /v1/me refreshed, its toast or the fresh check, focus kept on the row.

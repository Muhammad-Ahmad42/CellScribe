"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { EnergyWords } from "../lib/energy-words";
import type { EnergyCandidate } from "../schemas/energy-schema";
import {
  createEnergySendStore,
  energySendKey,
  sendCandidate,
} from "../store/energy-store";

type SendInput = {
  workspaceId: string;
  words: EnergyWords;
  onExists: () => void;
};

type Held = { candidateId: string; proposalId: string };

function useSendFailure(words: EnergyWords) {
  const { show } = useToast();
  return (error: AppError, retry: () => void) => {
    if (error.kind === "rate_limited") {
      const seconds = error.retryAfter ?? 0;
      const message = fillTemplate(words.toasts.rateLimited, { seconds });
      return void show({ tone: "alert", message, retryAfter: seconds });
    }
    const action = { label: words.toasts.retry, onAct: retry };
    show({ tone: "alert", message: words.toasts.failed, action });
  };
}

export function useEnergySend({ workspaceId, words, onExists }: SendInput) {
  const store = useScopedStore(
    energySendKey(workspaceId),
    createEnergySendStore,
  );
  const router = useRouter();
  const { show } = useToast();
  const fail = useSendFailure(words);
  const [busy, setBusy] = useState(false);
  const [exists, setExists] = useState<Held | null>(null);
  const open = (proposalId: string) =>
    router.push(hrefFor("changes.proposal", { workspaceId, proposalId }));
  const send = async (candidate: EnergyCandidate) => {
    if (busy) return;
    setBusy(true);
    setExists(null);
    const outcome = await sendCandidate(store, workspaceId, candidate.id);
    setBusy(false);
    if (!outcome.ok) {
      return fail(outcome.error, () => void send(candidate));
    }
    if (!outcome.data) return;
    const { kind, proposalId } = outcome.data;
    if (kind === "exists") {
      setExists({ candidateId: candidate.id, proposalId });
      return onExists();
    }
    const cellName = candidate.cell_name;
    const message = fillTemplate(words.toasts.sent, { cellName });
    show({ tone: "status", message });
    open(proposalId);
  };
  return { busy, exists, send, open };
}

export type EnergySend = ReturnType<typeof useEnergySend>;
// D13's send (D13 §7): one keyed POST, then the toast and D14; or the 409 banner, the 429 toast, or the alert with Retry.

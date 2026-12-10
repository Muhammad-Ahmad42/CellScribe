"use client";

import { useState } from "react";

import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import type { ActionLibraryWords } from "../lib/action-library-words";
import type { LibraryAction } from "../schemas/library-action-schema";
import {
  type ActionLibraryStore,
  retireLibraryAction,
} from "../store/action-library-store";
import { useLibraryActionFailure } from "./use-library-action-failure";

type RetireContext = {
  store: ActionLibraryStore;
  workspaceId: string;
  words: ActionLibraryWords;
  setConflict: (shown: boolean) => void;
};

const focusLater = (id: string) =>
  requestAnimationFrame(() => document.getElementById(id)?.focus());

export function useLibraryActionRetire(context: RetireContext) {
  const { store, workspaceId, words, setConflict } = context;
  const { show } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const place = useLibraryActionFailure({
    store,
    words,
    setConflict,
    onGone: () => undefined,
  });
  const retire = async (action: LibraryAction, then: string) => {
    setBusyId(action.id);
    const outcome = await retireLibraryAction(store, workspaceId, action);
    setBusyId(null);
    if (!outcome.ok) {
      return place(outcome.error, "retire", () => void retire(action, then));
    }
    setConflict(false);
    const message = fillTemplate(words.toasts.retired, { title: action.title });
    show({ tone: "status", message });
    focusLater(then);
  };
  return {
    busyId,
    retire: (action: LibraryAction, then: string) => void retire(action, then),
  };
}
// J13's retire after O13 (J13 §7): the POST with If-Match, the toast and focus on the next row's Edit, or the refusal placed.

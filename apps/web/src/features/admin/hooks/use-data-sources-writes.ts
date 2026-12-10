"use client";

import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import type { DataSourcesWords } from "../lib/data-sources-words";
import type { Source } from "../schemas/data-sources-schema";
import {
  type DataSourcesStore,
  updateDataSource,
} from "../store/data-sources-store";
import { useDataSourcesFailure } from "./use-data-sources-failure";

export interface WritesContext {
  workspaceId: string;
  store: DataSourcesStore;
  words: DataSourcesWords;
  announce: (message: string) => void;
  onConflict: () => void;
}

export function usePauseSource(context: WritesContext) {
  const { workspaceId, store, words, announce, onConflict } = context;
  const { show } = useToast();
  const fail = useDataSourcesFailure({ words, onConflict });
  const mailbox = words.mailbox;
  const setPaused = async (source: Source, paused: boolean): Promise<void> => {
    const body = { paused };
    const outcome = await updateDataSource(store, workspaceId, source, body);
    if (!outcome.ok) {
      const message = paused ? mailbox.pauseFailed : mailbox.resumeFailed;
      return fail(outcome.error, message, () => void setPaused(source, paused));
    }
    if (!paused) {
      return void show({ tone: "status", message: mailbox.resumedToast });
    }
    announce(mailbox.announcePaused);
    const next = outcome.data?.data.find(({ id }) => id === source.id);
    const onAct = () => void setPaused(next ?? source, false);
    const action = { label: mailbox.undo, onAct };
    show({ tone: "status", message: mailbox.pausedToast, action });
  };
  return setPaused;
}

export function useSaveArrival(context: WritesContext) {
  const { workspaceId, store, words, onConflict } = context;
  const { show } = useToast();
  const fail = useDataSourcesFailure({ words, onConflict });
  const save = async (source: Source, time: string): Promise<boolean> => {
    const body = { usual_arrival: time };
    const outcome = await updateDataSource(store, workspaceId, source, body);
    if (outcome.ok) {
      const message = fillTemplate(words.arrival.saved, { time });
      show({ tone: "status", message });
      return true;
    }
    fail(outcome.error, words.arrival.failed, () => void save(source, time));
    return false;
  };
  return save;
}
// J7's source writes (J7 §7): pause and resume with Undo, and the usual arrival saved, each with If-Match and its failures.

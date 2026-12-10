"use client";

import { useState } from "react";

import type { SourceHandlers } from "../lib/data-sources-actions";
import type { DataSourcesWords } from "../lib/data-sources-words";
import type { SourcePage } from "../schemas/data-sources-schema";
import type { DataSourcesStore } from "../store/data-sources-store";
import { useDataSourcesTest } from "./use-data-sources-test";
import { usePauseSource, useSaveArrival } from "./use-data-sources-writes";

type ActionsContext = {
  workspaceId: string;
  store: DataSourcesStore;
  page: SourcePage | null;
  words: DataSourcesWords;
};

export function useDataSourcesActions(context: ActionsContext) {
  const [conflict, setConflict] = useState(false);
  const [status, setStatus] = useState("");
  const onConflict = () => {
    setConflict(true);
    void context.store.getState().refresh();
  };
  const writes = { ...context, announce: setStatus, onConflict };
  const setPaused = usePauseSource(writes);
  const saveArrival = useSaveArrival(writes);
  const test = useDataSourcesTest(writes);
  const handlers: SourceHandlers = {
    test: (source) => {
      setConflict(false);
      return test(source);
    },
    setPaused: (source, paused) => {
      setConflict(false);
      return setPaused(source, paused);
    },
    saveArrival: (source, time) => {
      setConflict(false);
      return saveArrival(source, time);
    },
  };
  return { handlers, conflict, status, announce: setStatus };
}
// J7's actions in one place (J7 §7): Test, Pause, the usual arrival, the conflict banner they may raise and the one status line.

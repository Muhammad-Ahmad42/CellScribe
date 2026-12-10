"use client";

import { useStore } from "zustand";

import { displayName, fillTemplate } from "@/lib/format";
import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { DataSourcesWords } from "../lib/data-sources-words";
import {
  createSiteUploadStore,
  type SiteOutcome,
} from "../store/data-sources-upload-store";

type SiteUploadContext = {
  workspaceId: string;
  words: DataSourcesWords;
  announce: (message: string) => void;
  onImported: () => void;
};

function useSettle({ words, announce, onImported }: SiteUploadContext) {
  const { show } = useToast();
  return (outcome: SiteOutcome) => {
    if (outcome.kind === "done") {
      const { sites, cells, groups, file_name } = outcome.result;
      const counts = {
        sites: sites ?? 0,
        cells: cells ?? 0,
        groups: groups ?? 0,
      };
      const message = fillTemplate(words.sites.imported, counts);
      show({ tone: "status", message });
      const file = displayName(file_name);
      announce(fillTemplate(words.sites.announceImported, { ...counts, file }));
      onImported();
    }
    if (outcome.kind === "failed" && outcome.error.kind === "rate_limited") {
      const seconds = outcome.error.retryAfter ?? 30;
      const message = fillTemplate(words.rateLimited, { seconds });
      show({ tone: "alert", message, retryAfter: seconds });
    }
  };
}

export function useSiteUpload(context: SiteUploadContext) {
  const { workspaceId, words, announce } = context;
  const store = useScopedStore(
    `admin.data-sources.site-upload:${workspaceId}`,
    () => createSiteUploadStore(workspaceId),
  );
  const row = useStore(store, (state) => state.row);
  const settle = useSettle(context);
  const stop = () => {
    const name = displayName(store.getState().row?.name ?? "");
    store.getState().stop();
    announce(fillTemplate(words.sites.stopped, { name }));
  };
  return {
    row,
    start: (file: File) => void store.getState().start(file).then(settle),
    retry: () => void store.getState().retry().then(settle),
    stop,
  };
}
// J7's site upload (J7 §7): the row from its store, its toast and status line when imported, a 429's wait, and Stop said aloud.

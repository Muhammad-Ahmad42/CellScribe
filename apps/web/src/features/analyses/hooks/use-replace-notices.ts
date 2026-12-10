"use client";

import { useEffect, useRef } from "react";

import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import type { LoadHealthWords } from "../lib/load-health-words";
import { isFinal, type UploadRow } from "../store/upload-rows";
import { useUploads } from "./use-uploads";

function outcomeOf(row: UploadRow) {
  const { state } = row;
  if (state.kind === "received" && state.file.state === "loaded") {
    return { done: true, score: state.file.health_score };
  }
  const lost = state.kind === "broken" || state.kind === "received";
  return lost ? { done: false, score: null } : null;
}

type NoticeOptions = {
  workspaceId: string;
  words: LoadHealthWords["replace"];
  onLoaded: () => void;
  onHeard: (line: string) => void;
};

export function useReplaceNotices(options: NoticeOptions) {
  const { workspaceId, words, onLoaded, onHeard } = options;
  const { rows } = useUploads(workspaceId);
  const { show } = useToast();
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    seen.current ??= new Set(rows.filter(isFinal).map((row) => row.key));
    for (const row of rows) {
      if (!row.replaces || !isFinal(row) || seen.current.has(row.key)) continue;
      seen.current.add(row.key);
      const outcome = outcomeOf(row);
      if (!outcome) continue;
      if (!outcome.done) {
        const message = fillTemplate(words.failed, { file: row.name });
        show({ tone: "alert", message });
        continue;
      }
      const { score } = outcome;
      const done = fillTemplate(words.done, {
        file: row.name,
        score: score ?? 0,
      });
      show({ tone: "status", message: done });
      onHeard(fillTemplate(words.heard, { file: row.name }));
      onLoaded();
    }
  }, [rows, words, show, onLoaded, onHeard]);
}
// E4's replacements finishing (E4 §7): a toast and a polite line when one loads, an alert toast when one fails, and the load read again.

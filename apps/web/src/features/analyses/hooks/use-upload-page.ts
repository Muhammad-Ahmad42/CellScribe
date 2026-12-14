"use client";

import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useEffect, useId, useState } from "react";

import { fillTemplate, pluralTemplate } from "@/lib/format";
import { useUnsaved } from "@/lib/unsaved";

import { focusAfterRow } from "../lib/row-focus";
import type { UploadWords } from "../lib/upload-words";
import { isWaiting } from "../store/upload-rows";
import { useUploads, useUploadsStore } from "./use-uploads";

export const UPLOAD_FROM = ["setup", "new-analysis"] as const;

const chooser = (dropId: string) => () =>
  document.getElementById(dropId)?.querySelector<HTMLElement>("button");

export function useUploadPage(workspaceId: string, words: UploadWords) {
  const uploads = useUploads(workspaceId);
  const store = useUploadsStore(workspaceId);
  const { rows, actions } = uploads;
  const [from] = useQueryState("from", parseAsStringLiteral(UPLOAD_FROM));
  const [overflow, setOverflow] = useState(false);
  const [status, setStatus] = useState("");
  const dropId = useId();
  const listId = useId();
  useUnsaved(rows.some(isWaiting));
  useEffect(() => () => actions.dropWaiting(), [actions]);
  const leaving = (key: string) => focusAfterRow(listId, key, chooser(dropId));
  return {
    ...uploads,
    from,
    overflow,
    status,
    dropId,
    listId,
    choose(files: File[]) {
      const { added, overflow: left } = actions.add(files);
      setOverflow(left > 0);
      setStatus(pluralTemplate(words.status.ready, added));
      if (store.getState().rows.some(isWaiting)) actions.upload();
    },
    remove(key: string) {
      const name = rows.find((row) => row.key === key)?.name ?? "";
      leaving(key);
      actions.remove(key);
      setStatus(fillTemplate(words.status.removed, { name }));
    },
    stop(key: string) {
      leaving(key);
      actions.stop(key);
    },
    retry: actions.retry,
    clear: actions.clearFinished,
    upload: actions.upload,
  };
}
// E3's controls (E3 §7): the way back, the files chosen within the limits, remove, stop and retry with focus kept, and the guard.

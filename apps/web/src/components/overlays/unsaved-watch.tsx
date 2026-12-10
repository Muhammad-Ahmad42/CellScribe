"use client";

import { createElement, useEffect } from "react";

import { createChunk, useChunk } from "@/lib/chunks";
import { useDraftsCleared } from "@/lib/drafts";
import { wakeMotion } from "@/lib/motion/motion-gate";
import { useUnsavedState } from "@/lib/unsaved";

import type { UnsavedDialogProps } from "./unsaved-dialog";
import type { UnsavedWords } from "./unsaved-words";
import { useUnsavedAnswer } from "./use-unsaved-answer";
import { useUnsavedGuard } from "./use-unsaved-guard";

const dialog = createChunk<UnsavedDialogProps>(async () => {
  const { UnsavedDialog } = await import("./unsaved-dialog");
  return UnsavedDialog;
});

export function UnsavedWatch({ words }: { words: UnsavedWords }) {
  const asking = useUnsavedState((state) => state.asking);
  const answer = useUnsavedAnswer(asking);
  const { view, error, retry } = useChunk(dialog, asking !== null);
  useDraftsCleared();
  useUnsavedGuard();
  useEffect(() => {
    if (asking) wakeMotion();
  }, [asking]);
  useEffect(() => {
    if (!asking || !error) return;
    const { title, body } = words[asking];
    answer(window.confirm(`${title}\n\n${body}`));
    retry();
  }, [asking, error, words, answer, retry]);
  if (!asking || !view) return null;
  return createElement(view, { reason: asking, words, onAnswer: answer });
}
// The guard at work: links and unload held back, its question (the browser's own box if the dialog can't load), drafts cleared.

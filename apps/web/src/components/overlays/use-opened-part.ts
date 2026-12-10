"use client";

import { useEffect, useEffectEvent } from "react";

import { type Chunk, useChunk } from "@/lib/chunks";
import { useToast } from "@/lib/toasts";

type OpenedPart = { open: boolean; failed: string; onFailed: () => void };

export function useOpenedPart<P>(chunk: Chunk<P>, part: OpenedPart) {
  const { open, failed, onFailed } = part;
  const { view, error, retry } = useChunk(chunk, open);
  const { show } = useToast();
  const fail = useEffectEvent(() => {
    show({ tone: "alert", message: failed });
    onFailed();
  });
  useEffect(() => {
    if (error) fail();
  }, [error]);
  useEffect(() => {
    if (!open && error) retry();
  }, [open, error, retry]);
  return error ? null : view;
}
// A dialog or editor opened from the page (B69): its code loads as it opens; a failed load says so in a toast and closes it.

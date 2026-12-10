"use client";

import { type ComponentType, useCallback, useEffect, useState } from "react";

import {
  type AppError,
  appError,
  NETWORK_TITLE,
  reportError,
} from "@/lib/errors";

import type { Chunk } from "./chunk";

export interface ChunkView<P> {
  view: ComponentType<P> | null;
  error: AppError | null;
  retry(): void;
}

function chunkError(failure: unknown): AppError {
  reportError(failure);
  return appError("unavailable", { title: NETWORK_TITLE, cause: "network" });
}

export function useChunk<P>(chunk: Chunk<P>, enabled = true): ChunkView<P> {
  const [view, setView] = useState(() => chunk.held());
  const [error, setError] = useState<AppError | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    chunk.load().then(
      (part) => live && setView(() => part),
      (failure: unknown) => live && setError(chunkError(failure)),
    );
    return () => {
      live = false;
    };
  }, [chunk, enabled, attempt]);
  const retry = useCallback(() => {
    setError(null);
    setAttempt((count) => count + 1);
  }, []);
  return { view, error, retry };
}
// Loads a part's chunk as it mounts: nothing until it is there, or an error for that part alone with a retry that asks again.

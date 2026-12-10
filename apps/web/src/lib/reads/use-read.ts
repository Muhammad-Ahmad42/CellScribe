"use client";

import { useEffect } from "react";
import { useStore } from "zustand";

import { type LiveEventType, useLiveEvent } from "@/lib/realtime";
import { type Resource, type ResourceStore, useScopedStore } from "@/lib/store";

import { openStore } from "./open-store";
import { useReadVisit } from "./read-visit";

export interface ReadSource<T> {
  key: string;
  events: readonly LiveEventType[];
  create(): ResourceStore<T>;
}

export interface ReadView<T> {
  resource: Resource<T>;
  retry(): void;
}

export function useRead<T>(source: ReadSource<T>, enabled = true): ReadView<T> {
  const store = useScopedStore(source.key, source.create);
  const opened = useReadVisit();
  useEffect(() => {
    if (!enabled || opened?.has(store)) return;
    opened?.add(store);
    openStore(store);
  }, [enabled, opened, store]);
  useLiveEvent(source.events, () => {
    if (enabled) void store.getState().refresh();
  });
  const resource = useStore(store, (state) => state.resource);
  return { resource, retry: () => void store.getState().refresh() };
}
// Reads one store: opened once per page visit (refetched when it already holds data), refreshed on its live events, retried on its own.

"use client";

import { useStore } from "zustand";

import type { LiveEventType } from "@/lib/realtime";
import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import {
  createSamplesMoreStore,
  createSamplesStore,
  createSessionStore,
  createTrackStore,
  samplesKey,
  sessionKey,
  showMoreSamples,
  trackKey,
} from "../store/field-session-store";

export const SESSION_EVENTS: readonly LiveEventType[] = [
  "job.progress",
  "reset",
];

export function useFieldSession(workspaceId: string, sessionId: string) {
  const key = sessionKey(sessionId);
  const create = () => createSessionStore(workspaceId, sessionId);
  return useRead({ key, events: SESSION_EVENTS, create });
}

export function useSessionRoute(
  workspaceId: string,
  sessionId: string,
  enabled: boolean,
) {
  const key = trackKey(sessionId);
  const create = () => createTrackStore(workspaceId, sessionId);
  return useRead({ key, events: SESSION_EVENTS, create }, enabled);
}

export function useSessionSamples(
  workspaceId: string,
  sessionId: string,
  enabled: boolean,
) {
  const key = samplesKey(sessionId);
  const create = () => createSamplesStore(workspaceId, sessionId);
  const store = useScopedStore(key, create);
  const more = useScopedStore(`${key}:more`, createSamplesMoreStore);
  const read = useRead({ key, events: SESSION_EVENTS, create }, enabled);
  return {
    ...read,
    more: useStore(more),
    showMore: () =>
      void showMoreSamples(store, more, { workspaceId, sessionId }),
  };
}
// K14's selector hooks: the session, a route's line and its readings with "Show more", each read once per visit and kept on live events.

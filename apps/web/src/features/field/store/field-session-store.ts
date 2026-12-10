import { createStore, type StoreApi } from "zustand";

import { asAppError, type AppError } from "@/lib/errors";
import type { SavedFile } from "@/lib/files/save-file";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  FieldSession,
  SessionSample,
  SessionTrack,
} from "../schemas/field-session-schema";
import { fieldSessionsService } from "../services";

export type SessionStore = ResourceStore<FieldSession>;
export type TrackStore = ResourceStore<SessionTrack>;

export type SamplesList = {
  rows: SessionSample[];
  next_cursor: string | null;
  total: number;
};
export type SamplesStore = ResourceStore<SamplesList>;

export interface SamplesMoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
}
export type SamplesMoreStore = StoreApi<SamplesMoreState>;

export const sessionKey = (sessionId: string) => `field.session:${sessionId}`;
export const trackKey = (sessionId: string) =>
  `field.session.track:${sessionId}`;
export const samplesKey = (sessionId: string) =>
  `field.session.samples:${sessionId}`;

export const createSamplesMoreStore = (): SamplesMoreStore =>
  createStore<SamplesMoreState>()(() => ({ status: "idle", error: null }));

export function createSessionStore(
  workspaceId: string,
  sessionId: string,
): SessionStore {
  return createResourceStore<FieldSession>(
    async ({ signal }) => ({
      data: await fieldSessionsService.get(workspaceId, sessionId, { signal }),
    }),
    {
      isEmpty: () => false,
      invalidatedBy: fieldSessionsService.subscribe,
    },
  );
}

export function createTrackStore(
  workspaceId: string,
  sessionId: string,
): TrackStore {
  return createResourceStore<SessionTrack>(
    async ({ signal }) => ({
      data: await fieldSessionsService.track(workspaceId, sessionId, {
        signal,
      }),
    }),
    { isEmpty: () => false, invalidatedBy: fieldSessionsService.subscribe },
  );
}

export function createSamplesStore(
  workspaceId: string,
  sessionId: string,
): SamplesStore {
  return createResourceStore<SamplesList>(
    async ({ signal }) => {
      const page = await fieldSessionsService.samples(
        workspaceId,
        sessionId,
        null,
        { signal },
      );
      const { data: rows, ...rest } = page;
      return { data: { rows, ...rest } };
    },
    {
      isEmpty: (list) => list.rows.length === 0,
      invalidatedBy: fieldSessionsService.subscribe,
    },
  );
}

export async function showMoreSamples(
  store: SamplesStore,
  more: SamplesMoreStore,
  ids: { workspaceId: string; sessionId: string },
) {
  const before = store.getState().resource.data;
  const cursor = before?.next_cursor;
  if (!before || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const { workspaceId, sessionId } = ids;
    const page = await fieldSessionsService.samples(
      workspaceId,
      sessionId,
      cursor,
    );
    const { resource } = store.getState();
    if (!resource.data) return;
    const rows = [...resource.data.rows, ...page.data];
    const data = { ...resource.data, rows, next_cursor: page.next_cursor };
    store.setState({ resource: { ...resource, data } });
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}

export function exportSession(
  workspaceId: string,
  sessionId: string,
): Promise<SavedFile> {
  return fieldSessionsService.export(workspaceId, sessionId);
}
// K14's stores (06 §6.3), keyed by session: the session, a route's line and readings with "Show more", and the results' workbook.

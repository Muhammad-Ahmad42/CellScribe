import type { SavedFile } from "@/lib/files/save-file";

import type {
  FieldSession,
  SessionSamplePage,
  SessionTrack,
} from "../schemas/field-session-schema";

type Options = { signal?: AbortSignal };

export interface FieldSessionsService {
  get(
    workspaceId: string,
    sessionId: string,
    options?: Options,
  ): Promise<FieldSession>;
  track(
    workspaceId: string,
    sessionId: string,
    options?: Options,
  ): Promise<SessionTrack>;
  samples(
    workspaceId: string,
    sessionId: string,
    cursor: string | null,
    options?: Options,
  ): Promise<SessionSamplePage>;
  export(
    workspaceId: string,
    sessionId: string,
    options?: Options,
  ): Promise<SavedFile>;
  subscribe?(listener: () => void): () => void;
}
// The field sessions service (K14 §6): one session, a route's line and readings, and the workbook of its results.

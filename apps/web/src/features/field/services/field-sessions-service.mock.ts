import { onMockControlsChanged, runMock } from "@/lib/mock";

import { sessionArriving0233 } from "../mocks/route-samples.fixtures";
import {
  mockExport,
  mockSamples,
  mockSession,
  mockTrack,
} from "../mocks/session-mock-reads";
import { SESSION_SOURCE } from "../mocks/session-source";
import type { FieldSessionsService } from "./field-sessions-service";

export const fieldSessionsService: FieldSessionsService = {
  get: (workspaceId, sessionId) =>
    runMock(SESSION_SOURCE, () => mockSession(workspaceId, sessionId), {
      partial: sessionArriving0233,
    }),
  track: (workspaceId, sessionId) =>
    runMock(SESSION_SOURCE, () => mockTrack(workspaceId, sessionId)),
  samples: (workspaceId, sessionId, cursor) =>
    runMock(SESSION_SOURCE, () => mockSamples(workspaceId, sessionId, cursor)),
  export: (workspaceId, sessionId) =>
    runMock(SESSION_SOURCE, () => mockExport(workspaceId, sessionId)),
  subscribe: (listener) => onMockControlsChanged(listener, SESSION_SOURCE),
};
// The mock field sessions service: K14's read, route and export from the session fixtures, under the field scenario.

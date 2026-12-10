import { onMockControlsChanged, runMock } from "@/lib/mock";

import {
  ACTION_LIBRARY_SOURCE,
  addMockAction,
  mockLibrary,
  retireMockAction,
  updateMockAction,
} from "../mocks/action-library-mock-state";
import type { LibraryActionsService } from "./library-actions-service";

export { resetMockActionLibrary } from "../mocks/action-library-mock-state";

export const libraryActionsService: LibraryActionsService = {
  list: (workspaceId, { retired }) =>
    runMock(ACTION_LIBRARY_SOURCE, () => mockLibrary(workspaceId, retired)),
  create: (workspaceId, body, { idempotencyKey }) =>
    runMock(ACTION_LIBRARY_SOURCE, () =>
      addMockAction(workspaceId, body, idempotencyKey),
    ),
  update: (workspaceId, actionId, body, { ifMatch }) =>
    runMock(ACTION_LIBRARY_SOURCE, () =>
      updateMockAction(workspaceId, actionId, body, ifMatch),
    ),
  retire: (workspaceId, actionId, { ifMatch }) =>
    runMock(ACTION_LIBRARY_SOURCE, () =>
      retireMockAction(workspaceId, actionId, ifMatch),
    ),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock library actions service: the library and its writes under the admin scenario, on the in-memory library.

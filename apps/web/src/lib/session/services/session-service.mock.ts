import { onMockControlsChanged, runMock } from "@/lib/mock";
import { getMockControls, scenarioFor, variantFor } from "@/lib/mock/controls";

import { buildMe, meShapeOf, withoutCapabilities } from "../mocks/build-me";
import { resetMockCreated } from "../mocks/mock-created";
import { resetMockProfile } from "../mocks/mock-profile";
import {
  mockSessionTimes,
  renewMockSession,
  resetMockSession,
} from "../mocks/mock-session-times";
import { setMockViewer } from "../mocks/mock-viewer";
import type { SessionService, SessionSnapshot } from "./session-service";

const SOURCE = "session";

const withoutAccess = () => scenarioFor(SOURCE) === "no_permission";

function snapshot(): SessionSnapshot {
  const { rolePreset, workspaceId, release } = getMockControls();
  const shape = meShapeOf(variantFor(SOURCE));
  const me = buildMe({ preset: rolePreset, workspaceId, release, shape });
  return {
    me: withoutAccess() ? withoutCapabilities(me) : me,
    ...mockSessionTimes(),
  };
}

function call<T>(produce: () => T): Promise<T> {
  return withoutAccess()
    ? Promise.resolve(produce())
    : runMock(SOURCE, produce);
}

export const sessionService: SessionService = {
  getMe: () => call(snapshot),
  markActive: () => call(() => renewMockSession()),
  signOut: async () => {
    resetMockSession();
    resetMockCreated();
    resetMockProfile();
    setMockViewer(null);
  },
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock session service (06 §5): /v1/me from the toolbar's preset, workspace and release; no permission strips capabilities.

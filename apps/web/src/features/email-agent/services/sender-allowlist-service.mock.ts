import { onMockControlsChanged, runMock } from "@/lib/mock";

import { AGENT_SETTINGS_SOURCE as SOURCE } from "../mocks/agent-settings-problems";
import { subscribeMockQuarantine } from "../mocks/quarantine-mock-state";
import {
  addMockSender,
  mockSenderPage,
  removeMockSender,
} from "../mocks/sender-allowlist-mock-state";
import type { SenderAllowlistService } from "./sender-allowlist-service";

export { resetMockAllowlist } from "../mocks/sender-allowlist-mock-state";

export const senderAllowlistService: SenderAllowlistService = {
  list: async (workspaceId, cursor) =>
    runMock(SOURCE, () => mockSenderPage(workspaceId, cursor), {
      empty: {
        ...mockSenderPage(workspaceId, null),
        data: [],
        next_cursor: null,
      },
    }),
  add: async (workspaceId, body, { idempotencyKey }) =>
    runMock(SOURCE, () => addMockSender(workspaceId, body, idempotencyKey)),
  remove: async (workspaceId, entryId) =>
    runMock(SOURCE, () => removeMockSender(workspaceId, entryId)),
  subscribe: (listener) => {
    const controls = onMockControlsChanged(listener, SOURCE);
    const held = subscribeMockQuarantine(listener);
    return () => {
      controls();
      held();
    };
  },
};
// The mock allowlist service: North's senders at 50 a page, refreshed when F7 adds one; added and removed in memory.

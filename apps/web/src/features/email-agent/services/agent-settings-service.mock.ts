import { onMockControlsChanged, runMock } from "@/lib/mock";

import {
  mockAgentSettings,
  saveMockAgentSettings,
} from "../mocks/agent-settings-mock-state";
import { AGENT_SETTINGS_SOURCE as SOURCE } from "../mocks/agent-settings-problems";
import type { AgentSettingsService } from "./agent-settings-service";

export { resetMockAgentSettings } from "../mocks/agent-settings-mock-state";

export const agentSettingsService: AgentSettingsService = {
  get: async (workspaceId) =>
    runMock(SOURCE, () => mockAgentSettings(workspaceId)),
  update: async (workspaceId, body, { idempotencyKey, ifMatch }) =>
    runMock(SOURCE, () =>
      saveMockAgentSettings(workspaceId, body, idempotencyKey, ifMatch),
    ),
  subscribe: (listener) => onMockControlsChanged(listener, SOURCE),
};
// The mock agent settings service: North's Agent tab under the email agent's scenario, saved in memory with If-Match and a key.

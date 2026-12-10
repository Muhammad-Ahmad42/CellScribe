import { onMockControlsChanged, runMock } from "@/lib/mock";

import { AGENT_SETTINGS_SOURCE as SOURCE } from "../mocks/agent-settings-problems";
import {
  mockFileRules,
  saveMockFileRules,
} from "../mocks/agent-settings-mock-state";
import type { FileRulesService } from "./file-rules-service";

export const fileRulesService: FileRulesService = {
  get: async (workspaceId) => runMock(SOURCE, () => mockFileRules(workspaceId)),
  replace: async (workspaceId, body, { idempotencyKey, ifMatch }) =>
    runMock(SOURCE, () =>
      saveMockFileRules(workspaceId, body, idempotencyKey, ifMatch),
    ),
  subscribe: (listener) => onMockControlsChanged(listener, SOURCE),
};
// The mock file rules service: the attachment rules under the email agent's scenario, saved in memory with If-Match and a key.

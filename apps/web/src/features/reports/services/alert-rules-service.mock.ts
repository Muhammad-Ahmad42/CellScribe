import { runMock } from "@/lib/mock";

import {
  createMockRule,
  pauseMockRule,
  updateMockRule,
} from "../mocks/alert-rules-mock-writes";
import { alertRulesFixtures } from "../mocks/alert-rules.fixtures";
import { asCaller } from "../mocks/schedules-access";
import { heldPage } from "../mocks/schedules-mock-state";
import { SCHEDULES_SOURCE } from "../mocks/schedules-variants";
import type { AlertRulesService } from "./alert-rules-service";

export const alertRulesService: AlertRulesService = {
  list: (workspaceId) =>
    runMock(
      SCHEDULES_SOURCE,
      () => asCaller(workspaceId, heldPage(workspaceId, "rules")),
      { empty: asCaller(workspaceId, alertRulesFixtures.empty) },
    ),
  create: (workspaceId, body, options) =>
    runMock(SCHEDULES_SOURCE, () =>
      createMockRule(workspaceId, body, options.idempotencyKey),
    ),
  update: (workspaceId, ruleId, body, options) =>
    runMock(SCHEDULES_SOURCE, () =>
      updateMockRule(workspaceId, ruleId, body, options.ifMatch),
    ),
  setPaused: (workspaceId, ruleId, paused, options) =>
    runMock(SCHEDULES_SOURCE, () =>
      pauseMockRule(workspaceId, ruleId, paused, options.ifMatch),
    ),
};
// The mock alert rules service: the held rules as the caller may act on them, and the writes on the held copy.

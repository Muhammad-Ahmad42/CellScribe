import { onMockControlsChanged, problemFixtures, runMock } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";

import { mockRules } from "../mocks/approvals-mock-state";
import type { ApprovalRulesService } from "./approval-rules-service";

const SOURCE = "approvals";

function rulesOf(workspaceId: string) {
  if (variantFor(SOURCE) === "rulesError") {
    throw structuredClone(problemFixtures.unavailable);
  }
  return mockRules(workspaceId);
}

export const approvalRulesService: ApprovalRulesService = {
  getRules: (workspaceId) => runMock(SOURCE, () => rulesOf(workspaceId)),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock approval rules: the fixture the variant names, filtered by flag; the variant rulesError fails the side card alone.

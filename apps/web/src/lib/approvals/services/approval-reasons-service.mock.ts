import { appError, signalFailure } from "@/lib/errors";
import { onMockControlsChanged, runMock } from "@/lib/mock";
import { getMockControls } from "@/lib/mock/controls";
import { mockMember } from "@/lib/session/mocks/mock-member";

import { approvalReasonsFixtures } from "../mocks/approval-reasons.fixtures";
import type { ApprovalReasons } from "../reject-reasons";
import type { ApprovalReasonsService } from "./approval-reasons-service";

const SOURCE = "approvalReasons";

function catalogue(workspaceId: string): ApprovalReasons {
  if (!mockMember(workspaceId)) {
    const problem = appError("not_found", { status: 404, title: "Not found" });
    signalFailure(problem, { url: null, method: "GET", source: SOURCE });
    throw problem;
  }
  const { release } = getMockControls();
  return structuredClone(approvalReasonsFixtures[release]);
}

export const approvalReasonsService: ApprovalReasonsService = {
  listReasons: (workspaceId) => runMock(SOURCE, () => catalogue(workspaceId)),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock reason catalogue: the release's fixture, to a member of the workspace only; O7 has no empty, partial or stale form.

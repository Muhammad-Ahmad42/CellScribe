import { onMockControlsChanged, runMock } from "@/lib/mock";

import {
  editMockDraft,
  mockComplaint,
  mockComplaintPage,
  sendMockForApproval,
  subscribeMockComplaints,
} from "../mocks/complaints-mock-state";
import { REPLY_SOURCE as SOURCE } from "../mocks/reply-problems";
import { type ComplaintsService, draftVersion } from "./complaints-service";

export { resetMockComplaints } from "../mocks/complaints-mock-state";

function read(workspaceId: string, complaintId: string) {
  const complaint = mockComplaint(workspaceId, complaintId);
  return { complaint, version: draftVersion(complaint) };
}

export const complaintsService: ComplaintsService = {
  listComplaints: (workspaceId, filters) =>
    runMock(SOURCE, () => mockComplaintPage(workspaceId, filters)),
  getComplaint: (workspaceId, complaintId) =>
    runMock(SOURCE, () => read(workspaceId, complaintId)),
  saveDraft: (workspaceId, { complaintId, replyId, body }, options) =>
    runMock(SOURCE, () => {
      editMockDraft(workspaceId, replyId, body, options);
      return read(workspaceId, complaintId);
    }),
  sendForApproval: (workspaceId, complaintId, contentHash, options) =>
    runMock(SOURCE, () =>
      sendMockForApproval(workspaceId, complaintId, contentHash, options),
    ),
  subscribe: (listener) => {
    const controls = onMockControlsChanged(listener, SOURCE);
    const complaints = subscribeMockComplaints(listener);
    return () => {
      controls();
      complaints();
    };
  },
};
// The mock complaints service: the care agent's or every complaint, one with its draft's version, an edit and a send for approval.

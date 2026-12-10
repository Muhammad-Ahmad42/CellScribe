import { onMockControlsChanged, runMock } from "@/lib/mock";

import { mockOutgoing, OUTGOING_SOURCE } from "../mocks/outgoing-mock-state";
import type { OutgoingService } from "./outgoing-service";

export const outgoingService: OutgoingService = {
  getOutgoing: (workspaceId, approvalId) =>
    runMock(OUTGOING_SOURCE, () => mockOutgoing(workspaceId, approvalId)),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock outgoing message service: an approval's message under the scenario; it has no empty, partial or stale form.

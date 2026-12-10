import { onMockControlsChanged, runMock } from "@/lib/mock";

import { EMAILS_SOURCE } from "../mocks/emails-problems";
import { mockMailboxes } from "../mocks/mailboxes-mock";
import type { MailboxesService } from "./mailboxes-service";

export const mailboxesService: MailboxesService = {
  listMailboxes: (workspaceId) =>
    runMock(EMAILS_SOURCE, () => mockMailboxes(workspaceId)),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock mailboxes service: North's one mailbox under the scenario and the variant that names its state.

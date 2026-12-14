import { mailboxesFixtures } from "@/features/email-agent/mocks/mailboxes.fixtures";
import {
  LIST_IDS,
  membersFixtures,
} from "@/features/reports/mocks/recipient-list-admin.fixtures";
import { MOCK_WORKSPACES } from "@/lib/session/mocks/mock-directory";

import { memberships } from "./seed-directory";
import type { SeedMailbox, SeedRecipientList } from "./seed-agent-types";

const LIST_NAME = "Optimisation team";
const ENGINEER = {
  address: "layla.haddad@example.com",
  name: "Layla Haddad",
  added_at: "2026-11-09T06:00:00Z",
};
const mailbox = mailboxesFixtures.connected.data[0];

const tail = (space: number) => `5a6b7c8d9e0${space + 1}`;

export function recipientLists(): SeedRecipientList[] {
  const roles = memberships();
  return MOCK_WORKSPACES.map(({ id }, space) => {
    const here = roles.filter((each) => each.workspace === id);
    const approver = here.find((each) => each.role === "workspace_admin");
    const proposer =
      here.find((each) => each.role === "manager") ??
      here.find((each) => each.person !== approver?.person);
    if (!approver || !proposer) throw new Error("seed: no list approver");
    return {
      id: `019a6f50-1a2b-7c3d-8e4f-${tail(space)}`,
      change_id: `019a6f51-1a2b-7c3d-8e4f-${tail(space)}`,
      approval_id: `019a6f52-1a2b-7c3d-8e4f-${tail(space)}`,
      workspace: id,
      name: LIST_NAME,
      created_by: proposer.person,
      approved_by: approver.person,
      created_at: "2026-11-09T08:00:00Z",
      decided_at: "2026-11-09T09:30:00Z",
      members: [
        ...(membersFixtures[LIST_IDS.optimisation] ?? []).map(
          ({ address, name, added_at }) => ({
            address,
            name: name ?? address,
            added_at,
          }),
        ),
        ENGINEER,
      ],
    };
  });
}

export function mailboxes(): SeedMailbox[] {
  if (!mailbox) throw new Error("seed: no mailbox fixture");
  return MOCK_WORKSPACES.map(({ id }, space) => ({
    id: `019a6f30-2b3c-7d4e-8f5a-6b7c8d9e0f${12 + space}`,
    workspace: id,
    address: space === 0 ? mailbox.address : `south-${mailbox.address}`,
    state: "connected" as const,
    state_since: mailbox.state_since,
  }));
}
// The approved internal recipient list and the hosted mailbox of each demo workspace, from the J11 and E3 fixtures.

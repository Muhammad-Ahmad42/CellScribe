import { usersInvitationsFixtures } from "@/features/admin/mocks/users-invitations.fixtures";
import { ORGANISATION } from "@/lib/session/mocks/mock-directory";

import type { SeedInvitation } from "./seed-types";

const roleKey = (label: string) => label.toLowerCase().replaceAll(" ", "_");

export const invitations = (): SeedInvitation[] =>
  usersInvitationsFixtures.organisation.data
    .filter((invitation) => invitation.state === "waiting")
    .map((invitation) => ({
      id: invitation.id,
      organisation: ORGANISATION.id,
      workspace: invitation.workspace_id,
      role: roleKey(invitation.role),
      email: invitation.email,
      invited_by: invitation.invited_by.id,
      created_at: invitation.created_at,
      expires_at: invitation.expires_at,
    }));
// The pending invitations of the organisation's fixtures: waiting ones only, with no token.

import * as z from "@/lib/zod";

import type { InvitationsSend } from "./invitation-schema";

export interface PersonValues {
  email: string;
  role: string;
  workspaceIds: string[];
}

export interface InviteValues {
  people: PersonValues[];
}

export const MAX_PEOPLE = 20;
export const EMAIL_MAX = 254;

export const emptyPerson = (workspaceId: string | null): PersonValues => ({
  email: "",
  role: "",
  workspaceIds: workspaceId ? [workspaceId] : [],
});

export const inviteDraftSchema = z.object({
  people: z
    .array(
      z.object({
        email: z.string(),
        role: z.string(),
        workspaceIds: z.array(z.string()),
      }),
    )
    .check(z.minLength(1), z.maxLength(MAX_PEOPLE)),
});

export function toRequest({ people }: InviteValues): InvitationsSend {
  return {
    invitations: people.map(({ email, role, workspaceIds }) => ({
      email: email.trim(),
      role,
      workspace_ids: workspaceIds,
    })),
  };
}
// O12's form values (O12 §6): up to 20 people, each with an address, a role key and workspace IDs; a draft is never anything else.

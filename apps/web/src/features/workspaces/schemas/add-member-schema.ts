import * as z from "@/lib/zod";

import type { MembershipCreate } from "./workspace-access-schema";

export interface AddMemberValues {
  personId: string;
  workspaceId: string;
  role: string;
}

export interface AddMemberMessages {
  person: string;
  workspace: string;
  role: string;
}

export const emptyAddMember = (
  workspaceId: string | null,
): AddMemberValues => ({
  personId: "",
  workspaceId: workspaceId ?? "",
  role: "",
});

export function addMemberSchema(messages: AddMemberMessages) {
  const chosen = (message: string) =>
    z.string().check(z.minLength(1, { error: message }));
  return z.object({
    workspaceId: chosen(messages.workspace),
    personId: chosen(messages.person),
    role: chosen(messages.role),
  });
}

export function toMembershipCreate(values: AddMemberValues): MembershipCreate {
  return {
    workspace_id: values.workspaceId,
    user_id: values.personId,
    role: values.role,
  };
}
// I2's add form values (I2 §6.1): a person, a workspace and one of its role keys, each required, and the request they make.

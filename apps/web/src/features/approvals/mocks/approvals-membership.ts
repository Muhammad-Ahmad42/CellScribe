import { getMockControls, variantFor } from "@/lib/mock/controls";
import { type MockMember, mockMember } from "@/lib/session/mocks/mock-member";

import { fail } from "./approval-problems";

export function mockMembership(workspaceId: string): MockMember {
  return mockMember(workspaceId) ?? fail("notFound");
}

export function mockMembershipKey(): string {
  const controls = getMockControls();
  return [
    controls.release,
    controls.rolePreset,
    controls.workspaceId ?? "",
    variantFor("session") ?? "",
  ].join("|");
}
// Mock only: the person in a workspace (not theirs is not found), and what makes the approvals mock start again: who they are.

import type { Capability } from "@/config/capabilities";
import type { FlagName } from "@/config/flags";
import { getMockControls, variantFor } from "@/lib/mock/controls";

import { buildMe, meShapeOf } from "./build-me";

export interface MockMember {
  userId: string;
  userName: string;
  can: (capability: Capability) => boolean;
  flagOn: (flag: FlagName) => boolean;
}

export function mockMember(workspaceId: string): MockMember | null {
  const { rolePreset, workspaceId: chosen, release } = getMockControls();
  const shape = meShapeOf(variantFor("session"));
  const recipe = { preset: rolePreset, workspaceId: chosen, release, shape };
  const { user, organisations, workspaces } = buildMe(recipe);
  const member = workspaces.find(({ id }) => id === workspaceId);
  if (!member) return null;
  const flags: Readonly<Record<string, boolean | undefined>> = member.flags;
  const organisation = organisations.find(
    ({ id }) => id === member.organisation_id,
  );
  const capabilities: readonly string[] = [
    ...member.capabilities,
    ...(organisation?.capabilities ?? []),
  ];
  return {
    userId: user.id,
    userName: user.display_name,
    can: (capability) => capabilities.includes(capability),
    flagOn: (flag) => flags[flag] === true,
  };
}
export function mockOrganisationCan(
  organisationId: string,
  capability: Capability,
): boolean | null {
  const { rolePreset, workspaceId, release } = getMockControls();
  const shape = meShapeOf(variantFor("session"));
  const { organisations } = buildMe({
    preset: rolePreset,
    workspaceId,
    release,
    shape,
  });
  const found = organisations.find(({ id }) => id === organisationId);
  if (!found) return null;
  const held: readonly string[] = found.capabilities;
  return held.includes(capability);
}
// Mock only: the signed-in person in one workspace and its organisation, as the mock /v1/me builds them, or null when it is not theirs.

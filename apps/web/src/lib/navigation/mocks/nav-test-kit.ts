import type { Release } from "@/config/flags";
import type { Me } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { NORTH, ORGANISATION, SOUTH } from "@/lib/session/mocks/mock-directory";

import { accessFor, type NavigationAccess } from "../access";

export { NORTH, ORGANISATION, SOUTH };

export const inNorth = (me: Me): NavigationAccess =>
  accessFor(me, { workspaceId: NORTH.id });

export const inOrganisation = (me: Me): NavigationAccess =>
  accessFor(me, { organisationId: ORGANISATION.id });

export const preset = (name: string, release: Release = "v1"): Me =>
  buildMe({ preset: name, workspaceId: NORTH.id, release });

export function withoutAdmin(me: Me): Me {
  return {
    ...me,
    organisations: me.organisations.map((each) => ({
      ...each,
      is_admin: false,
      capabilities: [],
    })),
  };
}

export const PARAMS = {
  workspaceId: NORTH.id,
  organisationId: ORGANISATION.id,
} as const;
// Test kit for lib/navigation: access in North or the organisation for a /v1/me, role presets by release, and the shared params.

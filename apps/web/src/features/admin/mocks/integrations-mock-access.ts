import type { Capability } from "@/config/capabilities";
import { appError } from "@/lib/errors";
import { MFA_REQUIRED } from "@/lib/errors/fresh-check";
import { problemFixtures } from "@/lib/mock";
import { getMockControls } from "@/lib/mock/controls";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import {
  capabilitiesOf,
  ROLE_DISPLAY,
  rolePreset,
} from "@/lib/session/mocks/role-presets";

import type { WithheldAction } from "../schemas/integrations-schema";

const TRACE = "6a1c3e5b7d9f4a2c8e0b2d4f6a8c1e3b";

function holds(capability: Capability): boolean {
  const { rolePreset: name, release } = getMockControls();
  const { role } = rolePreset(name);
  if (!role) return false;
  return capabilitiesOf(role, release, "workspace").includes(capability);
}

export const canManageIntegrations = () => holds("integrations.manage");
export const canManageKeys = () => holds("api_keys.manage");

export function withheld(action: string): WithheldAction[] {
  const roles = CAPABILITY_GRANTS["integrations.manage"].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  return [
    {
      action,
      code: "missing_capability",
      reason: `${roles.join(" or ")}s manage integrations.`,
      required_roles: roles,
    },
  ];
}

export const integrationProblems = {
  validation: appError("validation", {
    status: 422,
    type: "/problems/validation",
    title: "The connection has problems",
    traceId: TRACE,
    fields: { address: ["Enter an address that starts with https://."] },
  }),
  keyValidation: appError("validation", {
    status: 422,
    type: "/problems/validation",
    title: "The key has problems",
    traceId: TRACE,
    fields: { "/scopes": ["Choose at least one scope."] },
  }),
  gone: appError("not_found", {
    status: 404,
    type: "/problems/not-found",
    title: "No such key",
    traceId: TRACE,
  }),
  mfaRequired: appError("permission", {
    status: 403,
    type: MFA_REQUIRED,
    title: "A fresh two-step check is needed",
    traceId: TRACE,
  }),
  unavailable: problemFixtures.unavailable,
  rateLimited: problemFixtures.rateLimited,
  forbidden: problemFixtures.forbidden,
};
// Mock only: J15's capabilities as the role holds them, the withheld reasons, and the refused writes' problems.

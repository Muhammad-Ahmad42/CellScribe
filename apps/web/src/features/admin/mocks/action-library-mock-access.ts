import { getMockControls } from "@/lib/mock/controls";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import {
  capabilitiesOf,
  ROLE_DISPLAY,
  rolePreset,
} from "@/lib/session/mocks/role-presets";

import type {
  LibraryAction,
  WithheldAction,
} from "../schemas/library-action-schema";

export function canManageLibrary(): boolean {
  const { rolePreset: name, release } = getMockControls();
  const { role } = rolePreset(name);
  if (!role) return false;
  const held = capabilitiesOf(role, release, "workspace");
  return held.includes("library_actions.manage");
}

function withheld(action: string): WithheldAction {
  const roles = CAPABILITY_GRANTS["library_actions.manage"].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  return {
    action,
    code: "missing_capability",
    reason: `${roles.join(" or ")}s change the action library.`,
    required_roles: roles,
  };
}

export const withheldAdd = (): WithheldAction[] =>
  canManageLibrary() ? [] : [withheld("add")];

export function forRole(action: LibraryAction): LibraryAction {
  if (action.retired_at) {
    return { ...action, allowed_actions: [], withheld_actions: [] };
  }
  if (canManageLibrary()) {
    return {
      ...action,
      allowed_actions: ["edit", "retire"],
      withheld_actions: [],
    };
  }
  return {
    ...action,
    allowed_actions: [],
    withheld_actions: [withheld("edit"), withheld("retire")],
  };
}
// Mock only: J13's actions as the role sees them, each row's edit and retire allowed, or withheld with the roles that hold them.

import { getMockControls } from "@/lib/mock/controls";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import {
  capabilitiesOf,
  ROLE_DISPLAY,
  rolePreset,
} from "@/lib/session/mocks/role-presets";

import type { WithheldAction } from "../lib/worklist-types";

function holdsCells(): boolean {
  const { rolePreset: name, release } = getMockControls();
  const { role } = rolePreset(name);
  return role
    ? capabilitiesOf(role, release, "workspace").includes("cells.read")
    : false;
}

export function episodeCellsWithheld(): WithheldAction[] {
  if (holdsCells()) return [];
  const roles = CAPABILITY_GRANTS["cells.read"].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  return [
    {
      action: "open_cell",
      code: "missing_capability",
      reason: `Needs the ${roles.join(" or ")} role.`,
      required_roles: roles,
    },
  ];
}
// Mock only: the episode's cells withhold "open_cell" when the signed-in preset lacks cells.read, as the API would answer.

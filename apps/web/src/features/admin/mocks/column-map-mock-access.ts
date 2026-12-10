import type { Capability } from "@/config/capabilities";
import { getMockControls } from "@/lib/mock/controls";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import {
  capabilitiesOf,
  ROLE_DISPLAY,
  rolePreset,
} from "@/lib/session/mocks/role-presets";

import type { ColumnMap } from "../schemas/column-map-schema";
import type { KpiFormulaPage } from "../schemas/kpi-formula-schema";

type Withheld = ColumnMap["withheld_actions"][number];

function held(capability: Capability): boolean {
  const { rolePreset: name, release } = getMockControls();
  const { role } = rolePreset(name);
  return role
    ? capabilitiesOf(role, release, "workspace").includes(capability)
    : false;
}

function missing(action: string, capability: Capability): Withheld {
  const roles = CAPABILITY_GRANTS[capability].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  return {
    action,
    code: "missing_capability",
    reason: `Needs the ${roles.join(" or ")} role.`,
    required_roles: roles,
  };
}

export function mapForRole(map: ColumnMap): ColumnMap {
  if (held("sources.manage")) return map;
  return {
    ...map,
    allowed_actions: [],
    withheld_actions: [
      ...map.allowed_actions.map((action) => missing(action, "sources.manage")),
      ...map.withheld_actions,
    ],
  };
}

export function kpisForRole(page: KpiFormulaPage): KpiFormulaPage {
  if (held("kpis.manage")) return page;
  return { ...page, withheld_actions: [missing("edit", "kpis.manage")] };
}
// Mock only: what the signed-in preset may do on J8, the map's actions and the KPI edit withheld with their roles, as the API would answer.

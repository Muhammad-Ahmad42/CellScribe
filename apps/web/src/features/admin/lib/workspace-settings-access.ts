import type {
  KpiSettingPage,
  WorkspaceSettings,
} from "../schemas/workspace-settings-schema";

export interface WorkspaceSettingsAccess {
  details: boolean;
  zone: boolean;
  limits: boolean;
  kpis: boolean;
  viewOnly: boolean;
  zoneReason: string | null;
  roles: string[];
}

export function settingsAccessOf(
  settings: WorkspaceSettings,
  page: KpiSettingPage | null,
): WorkspaceSettingsAccess {
  const allowed: readonly string[] = settings.allowed_actions;
  const withheld = (action: string) =>
    settings.withheld_actions.find((each) => each.action === action);
  const kpis =
    page !== null &&
    !page.withheld_actions.some(({ action }) => action === "edit");
  const details = allowed.includes("edit_details");
  const zone = allowed.includes("edit_time_zone");
  const limits = allowed.includes("edit_limits");
  return {
    details,
    zone,
    limits,
    kpis,
    viewOnly: !details && !zone && !limits && !kpis,
    zoneReason: withheld("edit_time_zone")?.reason ?? null,
    roles: withheld("edit_details")?.required_roles ?? [],
  };
}
// What J6 lets the person change, as the API reports it (P72; 0009 · C13): each part's allowed action, the zone's reason and the roles.

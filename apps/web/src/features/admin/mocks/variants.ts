import { ACTION_LIBRARY_VARIANTS } from "./action-library-variants";
import { AUDIT_VARIANTS } from "./audit-variants";
import { BRANDING_VARIANTS } from "./branding-variants";
import { DATA_SOURCES_VARIANTS } from "./data-sources-variants";
import { DEPLOYMENT_VARIANTS } from "./deployment-variants";
import { FILE_FORMATS_VARIANTS } from "./file-formats-variants";
import { INTEGRATIONS_VARIANTS } from "./integrations-variants";
import { LICENCE_VARIANTS } from "./licence-variants";
import { PLANS_VARIANTS } from "./plans-variants";
import { ROLES_VARIANTS } from "./roles-variants";
import { SERVICE_HEALTH_VARIANTS } from "./service-health-variants";
import { SSO_VARIANTS } from "./sso-variants";
import { USERS_VARIANTS } from "./users-variants";
import { WORKSPACE_SETTINGS_VARIANTS } from "./workspace-settings-variants";

export const ADMIN_VARIANTS: readonly string[] = [
  "long",
  "allStates",
  "optionsFieldOn",
  "optionsOneWorkspace",
  "sendError",
  "sendTimeout",
  "sendRateLimited",
  "sendForbidden",
  "sendFresh",
  ...ACTION_LIBRARY_VARIANTS,
  ...AUDIT_VARIANTS,
  ...BRANDING_VARIANTS,
  ...DATA_SOURCES_VARIANTS,
  ...DEPLOYMENT_VARIANTS,
  ...FILE_FORMATS_VARIANTS,
  ...INTEGRATIONS_VARIANTS,
  ...LICENCE_VARIANTS,
  ...PLANS_VARIANTS,
  ...ROLES_VARIANTS,
  ...SERVICE_HEALTH_VARIANTS,
  ...SSO_VARIANTS,
  ...USERS_VARIANTS,
  ...WORKSPACE_SETTINGS_VARIANTS,
];
// The admin fixture variants the scenario switcher lists (B6, O12): long and mixed lists, other options, and failed sends.

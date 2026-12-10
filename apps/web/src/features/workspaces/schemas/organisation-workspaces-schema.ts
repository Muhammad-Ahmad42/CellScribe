import {
  type components,
  organisationWorkspaceAllowed_actionsValues,
  withheldActionCodeValues,
  workspaceLoadStateValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type OrganisationWorkspace =
  components["schemas"]["OrganisationWorkspace"];
export type OrganisationWorkspacePage =
  components["schemas"]["OrganisationWorkspacePage"];
export type WorkspaceLoadBrief = components["schemas"]["WorkspaceLoadBrief"];
export type WorkspaceLoadState = components["schemas"]["WorkspaceLoadState"];

const withheldSchema = z.object({
  action: z.string(),
  code: z.enum(withheldActionCodeValues),
  reason: z.string(),
  required_roles: z.array(z.string()),
});

const loadSchema = z.object({
  state: z.enum(workspaceLoadStateValues),
  day: z.nullable(z.string()),
  finished_at: z.nullable(z.string()),
  files_loaded: z.nullable(z.int()),
  files_expected: z.nullable(z.int()),
  last_day: z.nullable(z.string()),
});

export const organisationWorkspaceSchema = z.object({
  id: z.uuid(),
  name: z.string().check(z.minLength(1)),
  operator_name: z.string(),
  region: z.string(),
  time_zone: z.string().check(z.minLength(1)),
  people_count: z.int().check(z.gte(0)),
  admin_count: z.int().check(z.gte(0)),
  is_member: z.boolean(),
  load: z.nullable(loadSchema),
  load_unavailable: z.nullable(z.enum(["not_member", "error"])),
  allowed_actions: z.array(z.enum(organisationWorkspaceAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});

export const organisationWorkspacePageSchema = z.object({
  data: z.array(organisationWorkspaceSchema),
  next_cursor: z.nullable(z.string()),
});
// I1's workspaces as the API answers them (I1 §6), parsed with Zod at the service edge, with the contract's types.

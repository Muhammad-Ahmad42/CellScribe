import { fillTemplate, pluralTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { OrganisationWorkspace } from "../schemas/organisation-workspaces-schema";
import type { OrganisationWorkspacesWords } from "./organisation-workspaces-words";
import { linkReason } from "./withheld-link";
import { type LoadView, loadView } from "./workspace-load-view";

export type RowAction = {
  label: string;
  name: string;
  allowed: boolean;
  reason?: string;
};

export type WorkspaceRowView = {
  id: string;
  name: string;
  operator: string;
  region: string;
  people: string;
  notMember: boolean;
  noAdmin: boolean;
  load: LoadView;
  open: RowAction & { href: string };
  access: RowAction & { href: string };
  assign: RowAction | null;
};

export type RowContext = {
  organisationId: string;
  canManageMembers: boolean;
  canOpenSettings: (workspaceId: string) => boolean;
};

function openOf(
  row: OrganisationWorkspace,
  words: OrganisationWorkspacesWords,
  context: RowContext,
) {
  const { actions } = words;
  const values = { workspace: row.name };
  const allowed = context.canOpenSettings(row.id);
  const held = row.is_member ? actions.openNoAccess : actions.openNotMember;
  return {
    label: actions.open,
    name: fillTemplate(actions.openName, values),
    allowed,
    reason: allowed ? undefined : fillTemplate(held, values),
    href: hrefFor("settings.general", { workspaceId: row.id }),
  };
}

function assignOf(
  row: OrganisationWorkspace,
  words: OrganisationWorkspacesWords,
) {
  const allowed = row.allowed_actions.includes("assign_me_admin");
  const withheld = row.withheld_actions.some(
    ({ action }) => action === "assign_me_admin",
  );
  if (!allowed && !withheld) return null;
  const { actions } = words;
  const needs = actions.accessReason;
  return {
    label: actions.assign,
    name: fillTemplate(actions.assignName, { workspace: row.name }),
    allowed,
    reason: allowed
      ? undefined
      : linkReason(row.withheld_actions, "assign_me_admin", needs),
  };
}

export function rowView(
  row: OrganisationWorkspace,
  words: OrganisationWorkspacesWords,
  context: RowContext,
): WorkspaceRowView {
  const { actions } = words;
  const { organisationId, canManageMembers } = context;
  return {
    id: row.id,
    name: row.name,
    operator: row.operator_name,
    region: row.region,
    people: pluralTemplate(words.people, row.people_count),
    notMember: !row.is_member,
    noAdmin: row.admin_count === 0,
    load: loadView(row, words),
    open: openOf(row, words, context),
    access: {
      label: actions.access,
      name: fillTemplate(actions.accessName, { workspace: row.name }),
      allowed: canManageMembers,
      reason: canManageMembers ? undefined : actions.accessReason,
      href: hrefFor(
        "organisation.memberships",
        { organisationId },
        { workspace: row.id },
      ),
    },
    assign: assignOf(row, words),
  };
}
// One row of I1 as the table and the cards draw it (I1 §4, §7): its lines, its load and its three actions with their reasons.

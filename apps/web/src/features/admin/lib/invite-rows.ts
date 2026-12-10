import { fillTemplate } from "@/lib/format";

import type {
  MembershipOptions,
  WorkspaceRoleOptions,
} from "../schemas/invitation-schema";
import type { InviteValues } from "../schemas/invite-people-schema";

export interface RoleChoice {
  value: string;
  label: string;
}

export function offered(
  workspaceId: string | null,
  options: MembershipOptions | null,
): string | null {
  if (!options || workspaceId === null) return workspaceId;
  const listed = options.workspaces.some(({ id }) => id === workspaceId);
  return listed ? workspaceId : null;
}

export function countsOf({ people }: InviteValues) {
  const invitations = people.reduce(
    (total, { workspaceIds }) => total + workspaceIds.length,
    0,
  );
  return { people: people.length, invitations };
}

export function rolesFor(
  options: MembershipOptions | null,
  chosen: readonly string[],
  current: string,
): RoleChoice[] {
  if (!options) return [];
  const all = options.workspaces;
  const from: WorkspaceRoleOptions[] = all.filter(({ id }) =>
    chosen.length ? chosen.includes(id) : true,
  );
  const [first, ...rest] = from;
  const offered = (first?.role_options ?? []).filter(({ key }) =>
    rest.every(({ role_options }) => role_options.some((o) => o.key === key)),
  );
  const found = offered.map(({ key, label }) => ({ value: key, label }));
  if (!current || found.some(({ value }) => value === current)) return found;
  const held = all
    .flatMap(({ role_options }) => role_options)
    .find(({ key }) => key === current);
  return held ? [...found, { value: held.key, label: held.label }] : found;
}

export function nameOfPerson(
  email: string,
  row: number,
  named: string,
  unnamed: string,
): string {
  const name = email.trim();
  return name
    ? fillTemplate(named, { name })
    : fillTemplate(unnamed, { n: row + 1 });
}
// O12's counts and the roles a row offers: the roles every chosen workspace offers, or every workspace's when none is chosen yet.

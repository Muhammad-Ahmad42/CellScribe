import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";

import type { UsersPageWords } from "../lib/users-words";
import type { OrganisationUser } from "../schemas/users-schema";

type PersonMembershipsCellProps = {
  words: UsersPageWords["people"];
  person: OrganisationUser;
};

export function PersonMembershipsCell({
  words,
  person,
}: PersonMembershipsCellProps) {
  const { memberships, is_org_admin } = person;
  return (
    <div className="flex flex-col items-start gap-1">
      {is_org_admin ? (
        <Pill tone="neutral" size="sm">
          {words.orgAdmin}
        </Pill>
      ) : null}
      {memberships.length === 0 ? (
        <span className="text-text-muted">{words.noWorkspace}</span>
      ) : (
        <ul className="flex flex-col">
          {memberships.map(({ workspace_id, workspace_name, role }) => (
            <li key={workspace_id}>
              <span aria-hidden="true">
                {fillTemplate(words.membership, {
                  workspace: workspace_name,
                  role,
                })}
              </span>
              <span className="sr-only">
                {fillTemplate(words.membershipSpoken, {
                  workspace: workspace_name,
                  role,
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
// A person's workspaces (J3 §4): the "Organisation admin" pill first, then one line per workspace with its role, or "No workspace".

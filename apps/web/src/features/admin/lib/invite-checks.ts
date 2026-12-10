import * as z from "@/lib/zod";

import type { MembershipOptions } from "../schemas/invitation-schema";
import {
  EMAIL_MAX,
  type InviteValues,
  type PersonValues,
} from "../schemas/invite-people-schema";

export type InviteIssue = { path: string[]; message: string; code: string };

const SEPARATOR = "\u001f";
const address = z.email();

export const problemOf = (name: string, ...details: string[]) =>
  [name, ...details].join(SEPARATOR);

export function splitProblem(message: string): [string, ...string[]] {
  const [name = message, ...details] = message.split(SEPARATOR);
  return [name, ...details];
}

function emailProblem(email: string): string | null {
  const text = email.trim();
  if (!text) return "emailMissing";
  if (text.length > EMAIL_MAX) return "emailLength";
  return address.safeParse(text).success ? null : "emailFormat";
}

const nameOf = (options: MembershipOptions | null, id: string) =>
  options?.workspaces.find((each) => each.id === id)?.name ?? "";

function roleProblem(
  person: PersonValues,
  options: MembershipOptions | null,
): string | null {
  if (!person.role) return "roleMissing";
  const lacking = options?.workspaces.find(
    ({ id, role_options }) =>
      person.workspaceIds.includes(id) &&
      !role_options.some(({ key }) => key === person.role),
  );
  if (!lacking) return null;
  const label = options?.workspaces
    .flatMap(({ role_options }) => role_options)
    .find(({ key }) => key === person.role)?.label;
  return problemOf("roleNotOffered", lacking.name, label ?? person.role);
}

function duplicateOf(
  people: readonly PersonValues[],
  row: number,
  options: MembershipOptions | null,
): string | null {
  const person = people[row];
  if (!person) return null;
  const email = person.email.trim().toLowerCase();
  const twice = person.workspaceIds.find((id) =>
    people
      .slice(0, row)
      .some(
        (before) =>
          before.email.trim().toLowerCase() === email &&
          before.workspaceIds.includes(id),
      ),
  );
  return twice ? problemOf("duplicate", nameOf(options, twice)) : null;
}

export function checkPeople(
  { people }: InviteValues,
  options: MembershipOptions | null,
): InviteIssue[] {
  return people.flatMap((person, row) => {
    const found: [string, string | null][] = [
      [
        "email",
        emailProblem(person.email) ?? duplicateOf(people, row, options),
      ],
      ["role", roleProblem(person, options)],
      ["workspaceIds", person.workspaceIds.length ? null : "workspaceMissing"],
    ];
    return found.flatMap(([field, message]) =>
      message
        ? [{ path: ["people", String(row), field], message, code: "invalid" }]
        : [],
    );
  });
}
// O12's checks of section 6 as one pure function: each row's address, its role in every chosen workspace, its workspaces, and repeats.

import { parseAsStringLiteral } from "nuqs";

export const USERS_TABS = ["people", "invitations"] as const;

export type UsersTab = (typeof USERS_TABS)[number];

export const USERS_QUERY = {
  tab: parseAsStringLiteral(["invitations"] as const),
};

export const tabOf = (value: string | null): UsersTab =>
  value === "invitations" ? "invitations" : "people";
// J3's tab in the address (P74): ?tab=invitations, absent for People, and any other value read as People.

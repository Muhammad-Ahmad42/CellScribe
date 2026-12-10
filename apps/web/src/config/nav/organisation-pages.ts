import { inAccount, inOrganisation } from "./nav-builders";
import type { PageSpec } from "./nav-types";

const inGroup = (order: number) =>
  ({ settings: { group: "organisation", order } }) as const;

export const ORGANISATION_PAGES = {
  "organisation.workspaces": inOrganisation(
    "/workspaces",
    "workspaces.read",
    inGroup(2),
  ),
  "organisation.memberships": inOrganisation("/memberships", "members.manage", {
    ...inGroup(3),
    query: ["workspace"],
  }),
  "organisation.users": inOrganisation("/users", "users.manage", {
    ...inGroup(4),
    query: ["tab"],
  }),
  "organisation.roles": inOrganisation("/roles", "roles.read", inGroup(5)),
  "organisation.singleSignOn": inOrganisation("/single-sign-on", "sso.manage", {
    ...inGroup(6),
    flag: "single_sign_on",
  }),
  "organisation.deployment": inOrganisation("/deployment", "deployments.read", {
    ...inGroup(7),
    flag: "self_hosted",
  }),
  "organisation.plans": inOrganisation("/plans", "usage.read", {
    ...inGroup(8),
    flag: "plans_and_licence",
    query: ["period", "payment"],
  }),
  "organisation.licence": inOrganisation("/licence", "licence.read", {
    ...inGroup(9),
    flag: "plans_and_licence",
  }),
  "account.profile": inAccount("/profile", {
    settings: { group: "account", order: 1 },
  }),
  "account.notifications": inAccount("/notification-preferences", {
    settings: { group: "account", order: 2 },
    query: ["workspace"],
  }),
} satisfies Record<string, PageSpec>;
// The organisation and account pages of 06b I and J: I1, I2, J3 to J5 and J17 to J19 after B2, then J1 and J2.

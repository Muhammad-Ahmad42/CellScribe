import { publicPage, setupPage } from "./nav-builders";
import type { PageSpec } from "./nav-types";

export const SIGN_IN_PAGES = {
  "auth.signIn": publicPage("/sign-in", { query: ["returnTo"] }),
  "auth.acceptInvitation": publicPage("/invitations/[invitationToken]"),
  "auth.verifyEmail": publicPage("/verify-email", { query: ["token"] }),
  "auth.forgotPassword": publicPage("/forgot-password"),
  "auth.resetPassword": publicPage("/reset-password/[resetToken]"),
  "auth.sessionExpired": publicPage("/session-expired", {
    query: ["returnTo"],
  }),
  "auth.signInFailed": publicPage("/sign-in-failed", {
    query: ["reason", "reference"],
  }),
  "onboarding.welcome": setupPage(
    "/org/[organisationId]/setup",
    "organisations.manage",
  ),
  "onboarding.organisation": setupPage(
    "/org/[organisationId]/setup/organisation",
    "organisations.manage",
    {
      area: "settings",
      settings: {
        group: "organisation",
        order: 1,
        search: { from: "settings" },
      },
      query: ["from"],
    },
  ),
  "onboarding.createWorkspace": setupPage(
    "/org/[organisationId]/setup/workspace",
    "workspaces.manage",
    { query: ["from"] },
  ),
  "onboarding.chooseWorkspace": setupPage("/workspaces"),
} satisfies Record<string, PageSpec>;
// The sign-in and first-time setup pages of 06b A and B: A1 to A7 in (auth), B1 to B4 in (setup).

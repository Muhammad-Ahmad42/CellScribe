import { signInAccounts } from "@/lib/session/mocks/sign-in.fixtures";

export const resetTokens = {
  valid: "reset-valid",
  expired: "reset-expired",
} as const;

export const resetLinkValid = {
  token: resetTokens.valid,
  email: signInAccounts.active.email,
} as const;

export const RESET_REQUEST_DELAY_MS = 300;

export const resetRequest = {
  known: signInAccounts.active.email,
  unknown: "nobody@example.com",
} as const;
// A4's and A5's fixtures (A4 §6, A5 §6): the reset link of the active account, an expired one, and the two addresses A4 is tried with.

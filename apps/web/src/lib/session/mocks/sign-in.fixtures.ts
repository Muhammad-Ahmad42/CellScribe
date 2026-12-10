export type SignInAccountState =
  "active" | "unverified" | "disabled" | "locked";

export interface SignInAccount {
  email: string;
  state: SignInAccountState;
}

export const demoPassword = "north-region-2026";

export const signInAccounts = {
  active: { email: "muhammad.aziz@example.com", state: "active" },
  unverified: { email: "sara.nasser@example.com", state: "unverified" },
  disabled: { email: "bilal.ahmed@example.com", state: "disabled" },
  locked: { email: "omer.farooq@example.com", state: "locked" },
} as const satisfies Record<SignInAccountState, SignInAccount>;

export const lockoutRule = {
  attempts: 5,
  lockMinutes: 15,
  resetHours: 12,
} as const;

export const signInReference = "4bf92f3577b34da6a3ce929d0e0e4736";

export const returnToCases = {
  kept: [
    "/w/ws_019a8c3e/approvals",
    "/w/019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10/approvals?tab=decided-today",
    "/account/profile",
  ],
  dropped: [
    "https://example.org",
    "//example.org",
    "/\\example.org",
    "/sign-in",
    "/sign-in/",
    "/sign-in?returnTo=/account",
    "/session-expired",
    "/sign-in-failed?reason=locked",
    "/w//approvals",
    "/w/x\u0001",
    "/w/x y",
    "javascript:alert(1)",
    "",
  ],
} as const;

export const SIGN_IN_VARIANTS = [
  "signInWrongPassword",
  "signInUnverified",
  "signInDisabled",
  "signInLocked",
] as const;

export type SignInVariant = (typeof SIGN_IN_VARIANTS)[number];
// A1's sign-in fixtures (A1 §6, P45): four accounts, their password, the lockout rule, the reference, returnTo cases and variants.

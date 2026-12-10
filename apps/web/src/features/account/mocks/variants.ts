import { SIGN_IN_VARIANTS } from "@/lib/session/mocks/sign-in.fixtures";

import { PREFERENCES_VARIANTS } from "./notification-preferences-variants";
import { PROFILE_VARIANTS } from "./profile-variants";

export const SIGN_IN_PAGE_VARIANTS = [
  "viewerActive",
  "viewerUnverified",
  "createAccountExists",
  "verifyNothingWaiting",
  "resendRateLimited",
] as const;

export const ACCOUNT_VARIANTS: readonly string[] = [
  ...SIGN_IN_VARIANTS,
  ...SIGN_IN_PAGE_VARIANTS,
  ...PREFERENCES_VARIANTS,
  ...PROFILE_VARIANTS,
];
// The variants the scenario switcher lists under Account: A1's forced answers, and A2 to A5's signed-in person, refusals and waits.

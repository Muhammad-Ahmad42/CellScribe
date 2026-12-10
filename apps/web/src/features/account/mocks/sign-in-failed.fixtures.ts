import { signInReference } from "@/lib/session/mocks/sign-in.fixtures";

export const signInFailedReasons = [
  "disabled",
  "locked",
  "company_sign_in_failed",
] as const;

export const signInFailedReference = signInReference;
// A7's fixtures (A7 §6): the three reasons it knows and the example trace ID that A1's failed answers carry.

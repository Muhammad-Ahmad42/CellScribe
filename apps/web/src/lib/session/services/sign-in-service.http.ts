import { appError } from "@/lib/errors";

import type { SignInAnswer, SignInService } from "./sign-in-service";

const HANDED_OVER =
  "Sign-in is served by the identity provider's own page, not by an API call (ADR 0005 §1).";

function handedOver(): Promise<SignInAnswer> {
  return Promise.reject(
    appError("unavailable", { title: HANDED_OVER, cause: "server" }),
  );
}

export const signInService: SignInService = {
  signIn: handedOver,
  signInWithCompany: handedOver,
};
// The live sign-in until Keycloak serves A1 (P2): no API takes a password, so it fails as unavailable and A1 shows its banner.

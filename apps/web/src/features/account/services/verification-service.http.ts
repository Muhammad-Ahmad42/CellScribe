import { appError } from "@/lib/errors";

import type { VerificationService } from "./verification-service";

const HANDED_OVER =
  "Email verification is the identity provider's own step (P2; ADR 0005 §1).";

function handedOver(): Promise<never> {
  return Promise.reject(
    appError("unavailable", { title: HANDED_OVER, cause: "server" }),
  );
}

export const verificationService: VerificationService = {
  status: handedOver,
  confirm: handedOver,
  resend: handedOver,
};
// The live verification service until Keycloak serves A3 (P2): it fails as unavailable, as A1's live sign-in does.

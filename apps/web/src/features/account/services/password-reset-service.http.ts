import { appError } from "@/lib/errors";

import type { PasswordResetService } from "./password-reset-service";

const HANDED_OVER =
  "Password reset is the identity provider's own flow (P2; ADR 0005 §1).";

function handedOver(): Promise<never> {
  return Promise.reject(
    appError("unavailable", { title: HANDED_OVER, cause: "server" }),
  );
}

export const passwordResetService: PasswordResetService = {
  request: handedOver,
  checkLink: handedOver,
  reset: handedOver,
};
// The live password reset service until Keycloak serves A4 and A5 (P2): it fails as unavailable, as A1's live sign-in does.

import { setMockViewer } from "@/lib/session/mocks/mock-viewer";
import { commonPasswords, passwordPolicy } from "./password-policy.fixtures";
import type {
  PasswordReset,
  ResetLink,
} from "../services/password-reset-service";
import { credentialProblems as problems } from "./credential-problems";
import { consumeReset, resetUsed } from "./mock-credentials";
import {
  RESET_REQUEST_DELAY_MS,
  resetLinkValid,
} from "./password-reset.fixtures";

export function linkOf(token: string): ResetLink {
  if (token !== resetLinkValid.token || resetUsed(token)) {
    return { state: "expired" };
  }
  return { state: "valid", email: resetLinkValid.email };
}

export const requestOf = () =>
  new Promise<void>((resolve) => setTimeout(resolve, RESET_REQUEST_DELAY_MS));

export function resetOf({ token, password }: PasswordReset) {
  const link = linkOf(token);
  if (link.state === "expired") throw problems.resetLinkExpired();
  if (password.length > passwordPolicy.maxLength) {
    throw problems.password("too_long");
  }
  if (commonPasswords.includes(password.toLowerCase())) {
    throw problems.password("too_common");
  }
  consumeReset(token);
  setMockViewer(link.email);
}
// Mock only: how A4 and A5's fixtures answer: the same reply for any address after a fixed wait, a link checked, a password saved once.

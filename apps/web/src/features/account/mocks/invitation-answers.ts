import { variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { appError } from "@/lib/errors";

import { sameAddress } from "../lib/same-address";
import { passwordPolicy, commonPasswords } from "./password-policy.fixtures";
import type {
  InvitationAccepted,
  InvitationsService,
  InvitationPreview,
  NewAccount,
} from "../services/invitations-service";
import { credentialProblems as problems } from "./credential-problems";
import {
  invitationAccepted,
  invitationAcceptedSouth,
  invitationExistingAccount,
  invitationNew,
  invitationTokens,
} from "./invitations.fixtures";
import {
  ACCOUNT_SOURCE,
  accountExists,
  consumeInvitation,
  createMockAccount,
  holdPending,
  invitationUsed,
  mockViewer,
} from "./mock-credentials";

const accepted = createMockIdempotency<InvitationAccepted>();

export function resetMockInvitations() {
  accepted.reset();
}

export function previewOf(token: string): InvitationPreview {
  if (token === invitationTokens.expired) throw problems.invitationExpired();
  if (token === invitationTokens.used || invitationUsed(token)) {
    throw problems.invitationUsed();
  }
  if (token === invitationTokens.existing) return invitationExistingAccount;
  if (token !== invitationTokens.new) throw problems.invitationInvalid();
  const known = accountExists(invitationNew.email);
  return { ...invitationNew, account_exists: known };
}

function checkPassword(password: string) {
  if (password.length > passwordPolicy.maxLength) {
    throw problems.password("too_long");
  }
  if (commonPasswords.includes(password.toLowerCase())) {
    throw problems.password("too_common");
  }
}

export function createAccountOf({ token, password }: NewAccount) {
  const preview = previewOf(token);
  if (variantFor(ACCOUNT_SOURCE) === "createAccountExists") {
    throw problems.accountExists();
  }
  checkPassword(password);
  createMockAccount(preview.email);
  holdPending(preview.email, `/invitations/${token}`);
}

function acceptNow(token: string): InvitationAccepted {
  const preview = previewOf(token);
  const viewer = mockViewer();
  if (!viewer) throw appError("session", { status: 401 });
  if (!sameAddress(viewer.email, preview.email)) throw problems.emailMismatch();
  if (!viewer.verified) throw problems.emailNotVerified();
  consumeInvitation(token);
  return token === invitationTokens.existing
    ? invitationAcceptedSouth
    : invitationAccepted;
}

export const acceptOf: InvitationsService["accept"] = async (token, key) =>
  accepted.run(key, { token }, () => acceptNow(token));
// Mock only: how the invitation fixtures answer (A2 §6, §8): the preview by token, a new account, and one accept per Idempotency-Key.

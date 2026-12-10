import type { AppError } from "@/lib/errors";

export const PROBLEM = {
  invitationExpired: "/problems/invitation-expired",
  invitationUsed: "/problems/invitation-used",
  invitationInvalid: "/problems/invitation-invalid",
  invitationEmailMismatch: "/problems/invitation-email-mismatch",
  emailNotVerified: "/problems/email-not-verified",
  accountExists: "/problems/account-exists",
  resetLinkExpired: "/problems/reset-link-expired",
} as const;

export type InvitationProblem =
  "expired" | "used" | "invalid" | "mismatch" | "unverified";

const BY_TYPE: Readonly<Record<string, InvitationProblem>> = {
  [PROBLEM.invitationExpired]: "expired",
  [PROBLEM.invitationUsed]: "used",
  [PROBLEM.invitationInvalid]: "invalid",
  [PROBLEM.invitationEmailMismatch]: "mismatch",
  [PROBLEM.emailNotVerified]: "unverified",
};

export function invitationProblemOf(error: AppError): InvitationProblem | null {
  return error.type ? (BY_TYPE[error.type] ?? null) : null;
}

export const isProblem = (error: AppError, type: string) => error.type === type;

export type PasswordProblem = "too_common" | "too_long";

export function passwordProblemOf(error: AppError): PasswordProblem | null {
  const codes = error.codes.password ?? [];
  if (codes.includes("too_common")) return "too_common";
  return codes.includes("too_long") ? "too_long" : null;
}
// The problem types the sign-in pages map by (A2 §6, A5 §7): never by text; the invitation states and the password codes.

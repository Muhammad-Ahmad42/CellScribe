import type { AppError } from "@/lib/errors/app-error";

export const MFA_REQUIRED = "/problems/mfa-required";

export const needsFreshCheck = (error: AppError): boolean =>
  error.type === MFA_REQUIRED;
// The fresh two-step check a write can ask for (ADR 0010): the problem type and the test for it.

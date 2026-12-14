import type { QuarantinedEmail } from "../schemas/quarantine-schema";

export const NOT_SCANNED_CODE = "quarantine_not_scanned";

export function isUnscanned(email: QuarantinedEmail): boolean {
  if (email.reasons.includes("scan_unavailable")) return true;
  if (email.attachments.some(({ verdict }) => verdict === "not_checked")) {
    return true;
  }
  const limits = email.reasons.includes("archive_limits");
  return (
    limits &&
    !email.attachments.some(({ verdict }) => verdict === "archive_limits")
  );
}

// Mock only: whether any part of a held email was never scanned, the API's rule for withholding its release.

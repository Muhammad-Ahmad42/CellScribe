export type FailedKind = "disabled" | "locked" | "company" | "unknown";

const REFERENCE = /^[0-9a-f]{32}$/;

export function failedKindOf(
  reason: string | undefined,
  singleSignOn: boolean,
): FailedKind {
  if (reason === "disabled") return "disabled";
  if (reason === "locked") return "locked";
  if (reason === "company_sign_in_failed" && singleSignOn) return "company";
  return "unknown";
}

export function wellFormedReference(value: string | undefined): string | null {
  return value && REFERENCE.test(value) ? value : null;
}
// A7's two checks (A7 §6): a known reason, or the general one; and a reference shown only as 32 lowercase hexadecimal characters.

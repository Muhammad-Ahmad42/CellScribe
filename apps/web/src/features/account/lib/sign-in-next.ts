import { hrefFor, safeReturnTo } from "@/lib/navigation";
import type { SignInAnswer } from "@/lib/session";

export type SignInStatus =
  "idle" | "submitting" | "wrong_credentials" | "unavailable";

export type SignInVia = "password" | "company";

export type FailedReason = "disabled" | "locked" | "company_sign_in_failed";

export type SignInNext =
  | { to: "app" }
  | { to: "verify" }
  | { to: "failed"; reason: FailedReason; reference: string | null };

export function nextOf({ result, reference }: SignInAnswer): SignInNext | null {
  if (result === "signed_in") return { to: "app" };
  if (result === "email_not_verified") return { to: "verify" };
  if (result === "wrong_credentials") return null;
  return { to: "failed", reason: result, reference };
}

export function hrefOfNext(next: SignInNext, returnTo: string | null): string {
  if (next.to === "app") return safeReturnTo(returnTo);
  if (next.to === "verify") return hrefFor("auth.verifyEmail");
  const query: Record<string, string> = { reason: next.reason };
  if (next.reference) query.reference = next.reference;
  return hrefFor("auth.signInFailed", {}, query);
}
// Where A1 goes after an answer (A1 §3, §8): returnTo or /, A3 to verify, A7 with its reason and reference; a wrong password stays.

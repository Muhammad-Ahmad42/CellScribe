import { SECOND_MS } from "@/config/session";
import { now } from "@/lib/clock";
import { variantFor } from "@/lib/mock/controls";

import type {
  SignInAnswer,
  SignInCredentials,
  SignInResult,
} from "../services/sign-in-service";
import {
  demoPassword,
  lockoutRule,
  type SignInAccountState,
  signInAccounts,
  signInReference,
  type SignInVariant,
} from "./sign-in.fixtures";

export const SIGN_IN_SOURCE = "account";

interface Failures {
  count: number;
  lastAt: number;
  lockedUntil: number | null;
}

const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;

const failures = new Map<string, Failures>();

const FORCED: Record<SignInVariant, SignInResult> = {
  signInWrongPassword: "wrong_credentials",
  signInUnverified: "email_not_verified",
  signInDisabled: "disabled",
  signInLocked: "locked",
};

const ON_RIGHT_PASSWORD: Record<SignInAccountState, SignInResult> = {
  active: "signed_in",
  unverified: "email_not_verified",
  disabled: "disabled",
  locked: "locked",
};

function answer(result: SignInResult): SignInAnswer {
  const failed = result === "disabled" || result === "locked";
  return { result, reference: failed ? signInReference : null };
}

function forcedResult(): SignInResult | null {
  const variant = variantFor(SIGN_IN_SOURCE);
  return variant && variant in FORCED ? FORCED[variant as SignInVariant] : null;
}

function accountState(address: string): SignInAccountState | null {
  const found = Object.values(signInAccounts).find(
    (account) => account.email === address,
  );
  return found?.state ?? null;
}

function lockedNow(address: string, at: number): boolean {
  const lockedUntil = failures.get(address)?.lockedUntil ?? null;
  return lockedUntil !== null && at < lockedUntil;
}

function failOnce(address: string, at: number): SignInAnswer {
  const held = failures.get(address);
  const fresh = !held || at - held.lastAt > lockoutRule.resetHours * HOUR_MS;
  const count = fresh ? 1 : held.count + 1;
  const locks = count >= lockoutRule.attempts;
  const lockedUntil = locks ? at + lockoutRule.lockMinutes * MINUTE_MS : null;
  failures.set(address, { count: locks ? 0 : count, lastAt: at, lockedUntil });
  return answer(locks ? "locked" : "wrong_credentials");
}

export function answerSignIn({
  email,
  password,
}: SignInCredentials): SignInAnswer {
  const forced = forcedResult();
  if (forced) return answer(forced);
  const address = email.trim().toLowerCase();
  const at = now();
  const state = accountState(address);
  if (state === "locked" || lockedNow(address, at)) return answer("locked");
  if (state === null || password !== demoPassword) {
    return failOnce(address, at);
  }
  failures.delete(address);
  return answer(ON_RIGHT_PASSWORD[state]);
}

export function answerCompanySignIn(): SignInAnswer {
  return answer("signed_in");
}

export function resetMockSignIn() {
  failures.clear();
}
// Mock only: how the sign-in fixtures answer, with the lockout of P45 for any address, so an unknown one reads like a wrong password.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { isAppError } from "@/lib/errors";
import { MOCK_SLOW_MS } from "@/lib/mock";
import {
  DEFAULT_CONTROLS,
  type Scenario,
  setMockControls,
} from "@/lib/mock/controls";

import { resetMockSignIn } from "../mocks/sign-in-answers";
import {
  demoPassword,
  lockoutRule,
  signInAccounts,
  signInReference,
} from "../mocks/sign-in.fixtures";
import { signInService } from "./sign-in-service.mock";

const NOW = Date.parse("2026-11-17T05:40:00Z");
const MINUTE = 60_000;

const attempt = (email: string, password = demoPassword) =>
  signInService.signIn({ email, password });

const results = async (email: string, password: string, times: number) => {
  const seen: string[] = [];
  for (let index = 0; index < times; index += 1) {
    seen.push((await attempt(email, password)).result);
  }
  return seen;
};

describe("the mock sign-in (A1 §6, P45)", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    resetMockSignIn();
  });

  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.useRealTimers();
  });

  it("signs the active account in with the fixture password, whatever its case and spaces", async () => {
    const email = ` ${signInAccounts.active.email.toUpperCase()} `;
    expect(await attempt(email)).toEqual({
      result: "signed_in",
      reference: null,
    });
  });

  it("A1 gives the same answer for an unknown email and a wrong password", async () => {
    const wrong = await attempt(signInAccounts.active.email, "not-it");
    const unknown = await attempt("nobody@example.com");
    expect(wrong).toEqual({ result: "wrong_credentials", reference: null });
    expect(unknown).toEqual(wrong);
  });

  it("answers the unverified, disabled and locked accounts as A1 §8 says", async () => {
    const { unverified, disabled, locked } = signInAccounts;
    expect((await attempt(unverified.email)).result).toBe("email_not_verified");
    expect(await attempt(disabled.email)).toEqual({
      result: "disabled",
      reference: signInReference,
    });
    expect((await attempt(disabled.email, "x")).result).toBe(
      "wrong_credentials",
    );
    expect((await attempt(locked.email, "x")).result).toBe("locked");
    expect(await attempt(locked.email)).toEqual({
      result: "locked",
      reference: signInReference,
    });
  });

  it("locks any address on the fifth wrong password in a row, for 15 minutes", async () => {
    const { attempts, lockMinutes } = lockoutRule;
    const email = signInAccounts.active.email;
    const seen = await results(email, "nope", attempts);
    expect(seen.at(-1)).toBe("locked");
    expect(seen.slice(0, -1).every((r) => r === "wrong_credentials")).toBe(
      true,
    );
    expect((await attempt(email)).result).toBe("locked");
    expect((await results("ghost@example.com", "x", attempts)).at(-1)).toBe(
      "locked",
    );
    vi.advanceTimersByTime(lockMinutes * MINUTE - 1);
    expect((await attempt(email)).result).toBe("locked");
    vi.advanceTimersByTime(1);
    expect((await attempt(email)).result).toBe("signed_in");
  });

  it("forces each outcome by the account source's variant", async () => {
    const forced = {
      signInWrongPassword: "wrong_credentials",
      signInUnverified: "email_not_verified",
      signInDisabled: "disabled",
      signInLocked: "locked",
    } as const;
    for (const [variant, result] of Object.entries(forced)) {
      setMockControls({ variants: { account: variant } });
      expect((await attempt(signInAccounts.active.email)).result).toBe(result);
    }
  });

  it("fails as unavailable under scenario error, for both ways in", async () => {
    setMockControls({ scenario: "error" });
    const failures = await Promise.allSettled([
      attempt(signInAccounts.active.email),
      signInService.signInWithCompany(),
    ]);
    for (const failure of failures) {
      expect(failure.status).toBe("rejected");
      const reason: unknown =
        failure.status === "rejected" ? failure.reason : null;
      expect(isAppError(reason) && reason.kind).toBe("unavailable");
    }
  });

  it.each<Scenario>(["empty", "partial", "stale", "no_permission"])(
    "answers as default under scenario %s",
    async (scenario) => {
      setMockControls({ overrides: { account: scenario } });
      expect((await attempt(signInAccounts.active.email)).result).toBe(
        "signed_in",
      );
    },
  );

  it("waits under scenario slow, and signs the company account in", async () => {
    setMockControls({ scenario: "slow" });
    let settled = false;
    const pending = signInService.signInWithCompany().then((answer) => {
      settled = true;
      return answer;
    });
    await vi.advanceTimersByTimeAsync(MOCK_SLOW_MS - 1);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect((await pending).result).toBe("signed_in");
  });
});
// Unit tests of the mock sign-in: fixtures, the same answer for an unknown address, the lockout, the variants and the scenarios.

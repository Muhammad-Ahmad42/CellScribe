import { describe, expect, it, vi } from "vitest";

import { problemFixtures } from "@/lib/mock";
import { deferred } from "@/lib/session/mocks/session-test-kit";
import type { SignInAnswer, SignInService } from "@/lib/session/services";

import { hrefOfNext } from "../lib/sign-in-next";
import { createSignInStore } from "./sign-in-store";

const CREDENTIALS = { email: "a@example.com", password: "p" };

function fakeService(answer: () => Promise<SignInAnswer>) {
  return {
    signIn: vi.fn<SignInService["signIn"]>(answer),
    signInWithCompany: vi.fn<SignInService["signInWithCompany"]>(answer),
  };
}

const answered =
  (result: SignInAnswer["result"], reference = null) =>
  () =>
    Promise.resolve({ result, reference });

describe("A1 sign-in store (06 §6)", () => {
  it("sends one request while one is running, and stays busy as it leaves", async () => {
    const pending = deferred<SignInAnswer>();
    const service = fakeService(() => pending.promise);
    const store = createSignInStore(service);
    const first = store.getState().signIn(CREDENTIALS);
    expect(await store.getState().signIn(CREDENTIALS)).toBeNull();
    expect(await store.getState().signInWithCompany()).toBeNull();
    expect(service.signIn).toHaveBeenCalledTimes(1);
    expect(store.getState()).toMatchObject({
      status: "submitting",
      via: "password",
    });
    pending.resolve({ result: "signed_in", reference: null });
    expect(await first).toEqual({ to: "app" });
    expect(store.getState().status).toBe("submitting");
  });

  it("stays on A1 with the wrong-password state", async () => {
    const store = createSignInStore(fakeService(answered("wrong_credentials")));
    expect(await store.getState().signIn(CREDENTIALS)).toBeNull();
    expect(store.getState()).toMatchObject({
      status: "wrong_credentials",
      via: null,
    });
  });

  it("shows unavailable when the password sign-in fails, and resets", async () => {
    const failing = () => Promise.reject(problemFixtures.unavailable);
    const store = createSignInStore(fakeService(failing));
    expect(await store.getState().signIn(CREDENTIALS)).toBeNull();
    expect(store.getState().status).toBe("unavailable");
    store.getState().reset();
    expect(store.getState()).toMatchObject({ status: "idle", via: null });
  });

  it("sends a failed company sign-in to A7 with the trace ID as its reference", async () => {
    const failing = () => Promise.reject(problemFixtures.unavailable);
    const store = createSignInStore(fakeService(failing));
    const next = await store.getState().signInWithCompany();
    expect(next).toEqual({
      to: "failed",
      reason: "company_sign_in_failed",
      reference: problemFixtures.unavailable.traceId,
    });
    expect(next && hrefOfNext(next, null)).toBe(
      `/sign-in-failed?reason=company_sign_in_failed&reference=${problemFixtures.unavailable.traceId}`,
    );
  });

  it("leads each answer to its page", () => {
    expect(hrefOfNext({ to: "app" }, "/account/profile")).toBe(
      "/account/profile",
    );
    expect(hrefOfNext({ to: "app" }, "//example.org")).toBe("/");
    expect(hrefOfNext({ to: "verify" }, "/account")).toBe("/verify-email");
    const locked = { to: "failed", reason: "locked", reference: null } as const;
    expect(hrefOfNext(locked, null)).toBe("/sign-in-failed?reason=locked");
  });
});
// Unit tests of A1's sign-in store: one request at a time, each status, the company failure's reference, and each answer's page.

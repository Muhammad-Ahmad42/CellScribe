import { describe, expect, it } from "vitest";

import { isAppError } from "@/lib/errors";

import { signInService } from "./sign-in-service.http";

describe("the live sign-in before Keycloak serves A1 (P2)", () => {
  it("takes no password and fails as unavailable, for both ways in", async () => {
    const calls = [
      signInService.signIn({ email: "a@example.com", password: "secret" }),
      signInService.signInWithCompany(),
    ];
    for (const call of calls) {
      const failure: unknown = await call.catch((error: unknown) => error);
      expect(isAppError(failure) && failure.kind).toBe("unavailable");
    }
  });
});
// Unit test of the live sign-in twin: no API path takes a password, so both ways in fail as unavailable until Phase 4.

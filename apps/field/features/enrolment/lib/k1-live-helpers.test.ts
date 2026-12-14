import { redirectSystemPath } from "@/app/+native-intent";

import { fromBase64Url, toBase64Url } from "./base64url";
import { personNameFrom } from "./id-token";

describe("K1 · live helpers", () => {
  it("makes a 256-bit device token of 43 base64url characters", () => {
    const token = toBase64Url(new Uint8Array(32).fill(255));
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("reads the person's name from the ID token", () => {
    const claims = toBase64Url(
      new TextEncoder().encode(JSON.stringify({ name: "Hamza Qureshi" })),
    );
    expect(fromBase64Url(claims)).toContain("Hamza");
    expect(personNameFrom(`head.${claims}.sig`)).toBe("Hamza Qureshi");
    expect(personNameFrom(undefined)).toBe("");
  });

  it("keeps the sign-in redirect away from the router", () => {
    const callback = "cellscribe-field://auth/callback?code=x&state=y";
    expect(redirectSystemPath({ path: callback, initial: false })).toBeNull();
    expect(redirectSystemPath({ path: callback, initial: true })).toBe(
      "/sign-in",
    );
    const dev = "exp://127.0.0.1:8081/--/auth/callback?code=x";
    expect(redirectSystemPath({ path: dev, initial: false })).toBeNull();
    const visit = "cellscribe-field://visits/v1";
    expect(redirectSystemPath({ path: visit, initial: false })).toBe(visit);
  });
});
// Tests for K1's live helpers: the device token's form, the name from the ID token, and the redirect kept from the router.

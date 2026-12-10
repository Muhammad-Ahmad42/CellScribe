import { describe, expect, it } from "vitest";

import {
  buildContentSecurityPolicy,
  createNonce,
} from "./content-security-policy";

describe("content security policy (06 §16)", () => {
  it("allows scripts only from the origin or with the nonce in production", () => {
    const policy = buildContentSecurityPolicy({
      nonce: "abc",
      isDevelopment: false,
    });
    expect(policy).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(policy).toContain("style-src 'self' 'nonce-abc';");
    expect(policy).not.toContain("unsafe-eval");
    expect(policy.replace("style-src-attr 'unsafe-inline'", "")).not.toContain(
      "unsafe-inline",
    );
  });

  it("keeps connections, frames and images to the rules of 06 §16", () => {
    const policy = buildContentSecurityPolicy({
      nonce: "abc",
      isDevelopment: false,
    });
    expect(policy).toContain("connect-src 'self'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("frame-src 'self'");
    expect(policy).toContain("worker-src 'self'");
    expect(policy).toContain("img-src 'self' blob: data:");
    expect(policy).toContain("style-src-attr 'unsafe-inline'");
    expect(policy).toContain("upgrade-insecure-requests");
  });

  it("adds only what React's debugging needs in development", () => {
    const policy = buildContentSecurityPolicy({
      nonce: "abc",
      isDevelopment: true,
    });
    expect(policy).toContain("'unsafe-eval'");
    expect(policy).toContain("style-src 'self' 'unsafe-inline'");
    expect(policy).not.toContain("upgrade-insecure-requests");
  });

  it("makes a different 16-byte nonce for every request", () => {
    const nonce = createNonce();
    expect(atob(nonce)).toHaveLength(16);
    expect(nonce).not.toBe(createNonce());
  });
});
// Unit tests of the content security policy builder.

import { describe, expect, it } from "vitest";

import { brandingSchema } from "./branding-schema";

const logoUrl = brandingSchema.shape.logo_url;

describe("J20 · Branding schema", () => {
  it("J20 holds the logo URL to the workspace's own logo path", () => {
    for (const ok of [
      "/v1/workspaces/ws-1/branding/logo",
      "/v1/workspaces/ws-1/branding/logo?version=5",
      null,
    ]) {
      expect(logoUrl.safeParse(ok).success).toBe(true);
    }
    for (const bad of [
      "//evil.example/x.png",
      "https://evil.example/x.png",
      "data:image/png;base64,AAAA",
      "/v1/workspaces/ws-1/branding/logo?version=5&x=1",
      "/v1/workspaces/a/b/branding/logo",
    ]) {
      expect(logoUrl.safeParse(bad).success).toBe(false);
    }
  });
});
// Unit test of J20's logo URL check (S4): only /v1/workspaces/{ws}/branding/logo with an optional version passes.

import { describe, expect, it } from "vitest";

import { DEPLOYMENT_ADDRESSES } from "./support";

describe("O4 · the build's support addresses", () => {
  it("O4 has no address when the build sets none", () => {
    expect(DEPLOYMENT_ADDRESSES).toEqual({
      supportUrl: undefined,
      statusUrl: undefined,
    });
  });
});
// Tests the build's support and status addresses: none when unset; the live public settings check them.

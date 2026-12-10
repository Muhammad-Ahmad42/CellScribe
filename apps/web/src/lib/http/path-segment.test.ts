import { describe, expect, it } from "vitest";

import { pathSegment } from "./path-segment";

describe("pathSegment (security W1)", () => {
  it("encodes an ID as one segment", () => {
    expect(pathSegment("019a8c3a-4e65-7f76-b087-c19daebfc005")).toBe(
      "019a8c3a-4e65-7f76-b087-c19daebfc005",
    );
    expect(pathSegment("a/b")).toBe("a%2Fb");
  });

  it.each(["", ".", ".."])(
    "refuses %j, which the browser would resolve upwards",
    (id) => {
      expect(() => pathSegment(id)).toThrow(
        expect.objectContaining({ kind: "not_found" }) as Error,
      );
    },
  );
});
// Tests the API path segment: an ID is encoded, and an empty or dot-only ID is refused as not found.

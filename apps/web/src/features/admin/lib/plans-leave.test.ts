import { afterEach, describe, expect, it, vi } from "vitest";

import { leaveForProvider } from "./plans-leave";

afterEach(() => vi.restoreAllMocks());

describe("J18 leaves for the payment provider", () => {
  it("J18 follows only an https address", () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { assign });
    expect(leaveForProvider("http://pay.example/session")).toBe(false);
    expect(leaveForProvider("javascript:alert(1)")).toBe(false);
    expect(leaveForProvider("not an address")).toBe(false);
    expect(assign).not.toHaveBeenCalled();
    expect(leaveForProvider("https://pay.example/session")).toBe(true);
    expect(assign).toHaveBeenCalledWith("https://pay.example/session");
    vi.unstubAllGlobals();
  });
});
// Tests J18's leave for the payment provider (review 3.8 S7): only https is followed.

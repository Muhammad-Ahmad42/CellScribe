import { codeProblem, groupCode, normaliseCode } from "./code";
import { normaliseServer } from "./field-config";

describe("K1 code and server rules", () => {
  it("K1 normalises a pasted code and regroups it", () => {
    expect(normaliseCode(" fake 2026 ")).toBe("FAKE2026");
    expect(normaliseCode("k7q2-m9xo")).toBe("K7Q2M9X0");
    expect(groupCode("fake2026")).toBe("FAKE-2026");
    expect(codeProblem("")).toBe("empty");
    expect(codeProblem("FAKE-12")).toBe("short");
    expect(codeProblem("FAKE-2026")).toBeNull();
  });

  it("K1 holds another server to https", () => {
    expect(normaliseServer("cellscribe.company.com")).toEqual({ address: "https://cellscribe.company.com" });
    expect(normaliseServer("http://cellscribe.company.com")).toEqual({ problem: "notHttps" });
    expect(normaliseServer("  ")).toEqual({ problem: "empty" });
    expect(normaliseServer("localhost")).toEqual({ problem: "invalid" });
  });
});
// Tests for K1's code normalisation and the other-server address rules.

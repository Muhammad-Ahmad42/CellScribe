import { describe, expect, it } from "vitest";

import { heldSend, sendIsHeld, type SendSources } from ".";

const MOCK: SendSources = { approvals: "mock", emailAgent: "mock" };
const LIVE: SendSources = { approvals: "http", emailAgent: "http" };

describe("sendIsHeld", () => {
  it.each([
    ["every source live", LIVE],
    ["a mixed build, approvals live", { ...MOCK, approvals: "http" }],
    ["a mixed build, the email agent live", { ...MOCK, emailAgent: "http" }],
  ] as const)("holds an external reply with %s", (_name, sources) => {
    expect(sendIsHeld("external_reply", sources)).toBe(true);
  });

  it("leaves an external reply as drawn when both sources are mocks, as in this test build", () => {
    expect(sendIsHeld("external_reply", MOCK)).toBe(false);
    expect(sendIsHeld("external_reply")).toBe(false);
  });

  it.each(["note", "reply", "complaint_reply", "report", "compliance_pack"])(
    "never holds a %s",
    (type) => {
      expect(sendIsHeld(type, LIVE)).toBe(false);
    },
  );
});

describe("heldSend", () => {
  it("refuses nothing in this test build, whose sources are mocks", () => {
    expect(heldSend("external_reply", "approved")).toBeNull();
    expect(heldSend("external_reply", "rejected")).toBeNull();
  });
});
// Unit tests of the external send rule: held unless both sources are mocks, mixed builds included, and no other subject touched.

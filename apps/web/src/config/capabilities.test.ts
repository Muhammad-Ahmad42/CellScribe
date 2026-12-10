import { capabilityValues } from "@cellscribe/contracts";
import { describe, expect, it } from "vitest";

import {
  CAPABILITIES,
  isOrganisationCapability,
  ORGANISATION_CAPABILITIES,
} from "./capabilities";

describe("the capability names (06 §2.1, 07b §4)", () => {
  it("lists exactly the contract's Capability enum, in its order", () => {
    expect([...CAPABILITIES]).toEqual([...capabilityValues]);
    expect(new Set(CAPABILITIES).size).toBe(CAPABILITIES.length);
  });

  it("marks the contract's first twelve as organisation capabilities", () => {
    expect([...ORGANISATION_CAPABILITIES]).toEqual(
      capabilityValues.slice(0, 12),
    );
    expect(isOrganisationCapability("users.manage")).toBe(true);
    expect(isOrganisationCapability("approvals.read")).toBe(false);
  });
});
// Config test: the capability list equals the contract's enum, and the organisation ones are its first twelve.

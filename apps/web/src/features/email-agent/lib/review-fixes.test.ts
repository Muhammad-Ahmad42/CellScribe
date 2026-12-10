import { describe, expect, it } from "vitest";

import { hasExternalPerson } from "./external-recipients";
import { heldAccess } from "./held-access";
import { parseAsUuid } from "./uuid-query";
import { quarantineFixtures } from "../mocks/quarantine.fixtures";
import type { QuarantinedEmail } from "../schemas/quarantine-schema";

const words = {
  infectedReason: "Infected",
  allowedReason: "Allowed",
  noReason: "No",
} as never;

describe("Batch 3.4 security fixes", () => {
  it("F7 reads ?email= and F8 reads ?complaint= only as UUIDs", () => {
    expect(parseAsUuid.parse("not-an-id")).toBeNull();
    expect(parseAsUuid.parse("<script>")).toBeNull();
    expect(parseAsUuid.parse("019a8d26-7a8b-7c9d-8e0f-1a2b3c4d5e01")).toBe(
      "019a8d26-7a8b-7c9d-8e0f-1a2b3c4d5e01",
    );
  });

  it("O6 routing sees any recipient with external set", () => {
    const inside = { external: false };
    expect(hasExternalPerson({ to: [inside], cc: [inside] })).toBe(false);
    expect(hasExternalPerson({ to: [inside], cc: [{ external: true }] })).toBe(
      true,
    );
  });

  it("F7 disables Release for an infected file even when the API allows it", () => {
    const base = quarantineFixtures.details[0] as QuarantinedEmail;
    const infected = {
      ...base,
      allowed_actions: ["release", "delete"],
      attachments: [{ name: "a.zip", verdict: "infected" }],
    } as unknown as QuarantinedEmail;
    expect(heldAccess(infected, "release", words)).toEqual({
      allowed: false,
      reason: "Infected",
    });
  });
});
// Unit tests of batch 3.4's security fixes: UUID-only query values, external recipients, and Release with an infected file.

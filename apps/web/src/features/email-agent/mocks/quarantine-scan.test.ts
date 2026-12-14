import { describe, expect, it } from "vitest";

import { quarantineFixtures } from "./quarantine.fixtures";
import { isUnscanned } from "./quarantine-scan";

const fixtures = quarantineFixtures.details;
const find = (subject: string) => {
  const found = fixtures.find((email) => email.subject === subject);
  if (!found) throw new Error(subject);
  return found;
};

describe("F7 · which held emails were never scanned", () => {
  it("F7 counts a held email whose scan could not run, or whose file was not checked", () => {
    expect(isUnscanned(quarantineFixtures.notScanned)).toBe(true);
    const reasonOnly = {
      ...find("Account statement"),
      reasons: ["scan_unavailable" as const],
    };
    expect(isUnscanned(reasonOnly)).toBe(true);
    const statement = find("Account statement");
    const unchecked = {
      ...statement,
      attachments: statement.attachments.map((file) => ({
        ...file,
        verdict: "not_checked" as const,
      })),
    };
    expect(isUnscanned(unchecked)).toBe(true);
  });

  it("F7 counts an email held at the message limits when no file is over the archive limits", () => {
    const limits = {
      ...find("Account statement"),
      reasons: ["archive_limits" as const],
      attachments: [],
    };
    expect(isUnscanned(limits)).toBe(true);
    expect(isUnscanned(find("Site photos"))).toBe(false);
  });

  it("F7 lets the other held emails be released, infected ones aside", () => {
    for (const email of fixtures) {
      expect(isUnscanned(email)).toBe(false);
    }
  });
});

// Unit tests of the mock's rule for an email never scanned: the reason, a file not checked, and the message limits.

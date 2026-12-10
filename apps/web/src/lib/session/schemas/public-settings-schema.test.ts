import { describe, expect, it } from "vitest";

import { NO_PUBLIC_SETTINGS } from "../public-settings";
import { parsePublicSettings, safeAddress } from "./public-settings-schema";

const REFUSED = [
  "http://support.cellscribe.example",
  "javascript:alert(1)",
  "JavaScript:alert(1)",
  "//support.cellscribe.example",
  "data:text/html,<script>alert(1)</script>",
  "ftp://status.cellscribe.example",
  "https://",
  "mailto:",
  "not a url",
  "",
  "   ",
  undefined,
  null,
  42,
];

describe("O4 · the public settings' addresses (06 Q24, P97)", () => {
  it("O4 accepts an https address, trimmed", () => {
    expect(
      safeAddress(" https://support.cellscribe.example/help ", ["https:"]),
    ).toBe("https://support.cellscribe.example/help");
  });

  it("O4 accepts a mailto contact only where mailto is allowed", () => {
    const mail = "mailto:support@cellscribe.example";
    expect(safeAddress(mail, ["https:", "mailto:"])).toBe(mail);
    expect(safeAddress(mail, ["https:"])).toBeNull();
  });

  it("O4 refuses http, javascript, protocol-relative, data and broken addresses", () => {
    for (const value of REFUSED) {
      expect(safeAddress(value, ["https:", "mailto:"]), String(value)).toBe(
        null,
      );
    }
  });

  it("O4 keeps each address on its own and turns the rest to none", () => {
    expect(
      parsePublicSettings({
        supportUrl: "mailto:support@cellscribe.example",
        statusUrl: "mailto:status@cellscribe.example",
        privacyUrl: "javascript:alert(1)",
        singleSignOn: "yes",
      }),
    ).toEqual({
      supportUrl: "mailto:support@cellscribe.example",
      statusUrl: null,
      privacyUrl: null,
      singleSignOn: false,
    });
  });

  it("O4 reads an answer that is not an object as no settings", () => {
    expect(parsePublicSettings(null)).toEqual(NO_PUBLIC_SETTINGS);
    expect(parsePublicSettings("https://x.example")).toEqual(
      NO_PUBLIC_SETTINGS,
    );
  });
});
// Tests the public settings' address rule: https and mailto for support, https elsewhere, every other address refused.

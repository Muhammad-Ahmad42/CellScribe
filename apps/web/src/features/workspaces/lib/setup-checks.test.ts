import { describe, expect, it } from "vitest";

import { appError } from "@/lib/errors";
import { countryOptions, zoneOptions } from "@/lib/format";
import { problemFixtures } from "@/lib/mock";

import { checkOrganisationDetails } from "../schemas/organisation-details-schema";
import {
  checkWorkspace,
  MAILBOX_PATTERN,
  toRequest,
} from "../schemas/create-workspace-schema";
import { failureOf } from "./write-failure";

const words = {
  failed: "failed",
  timeout: "timeout",
  rateLimited: "wait {seconds}",
  conflict: "conflict",
};

describe("B2 field rules (B2 §6)", () => {
  const valid = { name: "Sample Telecom", kind: "msp", country: "SA" };

  it("B2 accepts a name of 2 to 120 characters, a type and a country", () => {
    expect(checkOrganisationDetails(valid)).toEqual({});
    expect(checkOrganisationDetails({ ...valid, name: "ab" })).toEqual({});
    expect(
      checkOrganisationDetails({ ...valid, name: "a".repeat(120) }),
    ).toEqual({});
  });

  it("B2 names each problem", () => {
    expect(checkOrganisationDetails({ ...valid, name: "  " }).name).toBe(
      "nameMissing",
    );
    expect(checkOrganisationDetails({ ...valid, name: " a " }).name).toBe(
      "nameShort",
    );
    expect(
      checkOrganisationDetails({ ...valid, name: "a".repeat(121) }).name,
    ).toBe("nameLong");
    expect(checkOrganisationDetails({ ...valid, kind: "" }).kind).toBe(
      "typeMissing",
    );
    expect(checkOrganisationDetails({ ...valid, country: "ZZ" }).country).toBe(
      "countryMissing",
    );
  });
});

describe("B3 field rules (B3 §6, P47)", () => {
  it("B3 accepts the mailbox pattern of P47", () => {
    for (const ok of ["abc", "kpi-reports", "a.b-c.9", "a".repeat(40)]) {
      expect(MAILBOX_PATTERN.test(ok)).toBe(true);
    }
    for (const bad of [
      "ab",
      "-abc",
      "abc-",
      "ABC",
      "a b c",
      "a_b",
      "a".repeat(41),
    ]) {
      expect(MAILBOX_PATTERN.test(bad)).toBe(false);
    }
  });

  it("B3 trims the request and names the zone", () => {
    const values = {
      name: " North region ",
      operatorName: " Sample Telecom",
      region: "North ",
      timeZone: "Asia/Riyadh",
      mailboxLocalPart: "kpi-reports",
    };
    expect(checkWorkspace(values)).toEqual({});
    expect(toRequest(values)).toEqual({
      name: "North region",
      operator_name: "Sample Telecom",
      region: "North",
      time_zone: "Asia/Riyadh",
      mailbox_local_part: "kpi-reports",
    });
    expect(
      checkWorkspace({ ...values, timeZone: "Mars/Olympus" }).timeZone,
    ).toBe("missing");
  });
});

describe("what a refused write shows (B2 §7, B3 §7)", () => {
  it("puts server fields under their inputs", () => {
    const error = appError("validation", {
      status: 422,
      fields: { name: ["Bad"] },
    });
    expect(failureOf(error, words)).toEqual({
      to: "fields",
      fields: { name: "Bad" },
      otherwise: words.failed,
    });
  });

  it("names a 412 as the conflict banner", () => {
    expect(failureOf(appError("conflict", { status: 412 }), words)).toEqual({
      to: "banner",
      tone: "warning",
      message: "conflict",
    });
  });

  it("shows a rate limit as a toast with its seconds", () => {
    expect(failureOf(problemFixtures.rateLimited, words)).toEqual({
      to: "toast",
      message: "wait 30",
    });
  });

  it("tells a time-out from another failure", () => {
    expect(failureOf(problemFixtures.timeout, words)).toMatchObject({
      message: "timeout",
    });
    expect(failureOf(problemFixtures.unavailable, words)).toMatchObject({
      message: "failed",
    });
  });
});

describe("the setup choice lists (B2 §6, B3 §6)", () => {
  it("lists 249 countries by name, sorted", () => {
    const options = countryOptions();
    expect(options).toHaveLength(249);
    expect(options.find(({ value }) => value === "SA")?.label).toBe(
      "Saudi Arabia",
    );
    const labels = options.map(({ label }) => label);
    expect(labels).toEqual(
      [...labels].sort((a, b) => a.localeCompare(b, "en")),
    );
  });

  it("labels each zone with its offset today", () => {
    const riyadh = zoneOptions(Date.parse("2026-11-17T06:12:00Z")).find(
      ({ value }) => value === "Asia/Riyadh",
    );
    expect(riyadh?.label).toBe("Asia/Riyadh · UTC+03:00");
  });
});
// The field rules of B2 and B3, what a refused write shows, and the country and zone lists the forms offer.

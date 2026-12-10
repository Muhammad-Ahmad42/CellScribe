import { describe, expect, it } from "vitest";

import { DAILY, WEEKLY } from "../mocks/setup-fixture-parts";
import { setupPageWords } from "../mocks/setup-checklist-kit";
import { cadenceOf, formatsLine } from "./running-lines";
import { linkReason, stepReason } from "./withheld-link";

const words = setupPageWords.complete;
const monthly = {
  ...DAILY,
  cadence: "monthly",
  month_day: 1,
} as const;

describe("B7's schedule words", () => {
  it.each([
    [DAILY, "Every day at 07:00"],
    [WEEKLY, "Every Monday at 08:30"],
    [{ ...WEEKLY, weekday: 7 }, "Every Sunday at 08:30"],
    [monthly, "On day 1 of each month at 07:00"],
  ])("B7 words the cadence of schedule %#", (schedule, shown) => {
    expect(cadenceOf(schedule, words)).toBe(shown);
  });

  it.each([
    [["xlsx", "pdf"], "Excel and PDF"],
    [["pdf", "xlsx"], "Excel and PDF"],
    [["xlsx"], "Excel"],
    [["pdf"], "PDF"],
  ] as const)("B7 words the formats %j", (formats, shown) => {
    expect(formatsLine({ ...DAILY, formats: [...formats] }, words)).toBe(shown);
  });
});

describe("a held link's reason", () => {
  const held = (required_roles: string[], code = "missing_capability") => [
    { action: "open", code, reason: "The API's own reason", required_roles },
  ];
  const asWithheld = (list: ReturnType<typeof held>) =>
    list as Parameters<typeof linkReason>[0];
  const { checklist, mailbox } = setupPageWords;

  it("names the roles that can do the step", () => {
    expect(
      stepReason(asWithheld(held(["Organisation admin"])), checklist),
    ).toBe("Organisation admins can do this step");
    expect(
      stepReason(asWithheld(held(["Workspace admin", "Engineer"])), checklist),
    ).toBe("Workspace admins or Engineers can do this step");
  });

  it("falls back to the API's reason, and holds nothing back that is not withheld", () => {
    const none = asWithheld(held([]));
    const other = asWithheld(held(["Manager"], "superseded"));
    expect(stepReason(none, checklist)).toBe("The API's own reason");
    expect(linkReason(other, "open", mailbox.needsRoles)).toBe(
      "The API's own reason",
    );
    expect(linkReason(none, "open_schedules", mailbox.needsRoles)).toBe(
      undefined,
    );
  });
});
// Unit tests of B7's cadence and format words (B7 §6) and of why a link or a step is held (B5 §7).

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { startClockAt } from "@/lib/clock/clock";
import { clockFixtures } from "@/lib/mock/clock.fixtures";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { emailSummarySchema } from "../schemas/email-summary-schema";
import { mailboxPageSchema } from "../schemas/mailbox-schema";
import { emailSummaryService } from "./email-summary-service.mock";
import { resetMockEmails } from "./emails-service.mock";
import { mailboxesService } from "./mailboxes-service.mock";

const NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const SOUTH = "019a6f21-8e3b-7d14-b6c2-4a9f0e1d7c35";
const choose = (variants: Record<string, string> = {}, scenario = "default") =>
  setMockControls({
    ...DEFAULT_CONTROLS,
    release: "mvp",
    variants,
    scenario: scenario as typeof DEFAULT_CONTROLS.scenario,
  });

describe("the mock mailboxes and summary services (F1)", () => {
  beforeEach(() => {
    choose();
    startClockAt(Date.parse(clockFixtures.referenceMorning));
    resetMockEmails();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.useRealTimers();
  });

  it("F1 lists North's connected mailbox as the contract has it", async () => {
    const page = await mailboxesService.listMailboxes(NORTH);
    expect(mailboxPageSchema.safeParse(page).success).toBe(true);
    expect(page.data[0]).toMatchObject({
      address: "kpi-reports@mail.cellscribe.example",
      kind: "routing",
      state: "connected",
      last_received_at: "2026-11-18T05:37:00Z",
    });
  });

  it("F1 answers 404 for a workspace that is not North's", async () => {
    await expect(mailboxesService.listMailboxes(SOUTH)).rejects.toMatchObject({
      kind: "not_found",
    });
  });

  it("F1 shows a mailbox disconnected, paused or absent by variant", async () => {
    const state = async (name: string) => {
      choose({ emailAgent: name });
      return (await mailboxesService.listMailboxes(NORTH)).data[0]?.state;
    };
    expect(await state("mailboxDisconnected")).toBe("disconnected");
    expect(await state("mailboxPaused")).toBe("paused");
    expect(await state("mailboxNone")).toBeUndefined();
  });

  it("F1 words the summary's rules for the agent level", async () => {
    const day = "2026-11-18";
    const summary = await emailSummaryService.getSummary(NORTH, day);
    expect(emailSummarySchema.safeParse(summary).success).toBe(true);
    expect(summary.by_type[0]?.rule_label).toBe(
      "Replies on its own to the approved internal list",
    );
    choose({ emailAgent: "overviewObserve" });
    const observed = await emailSummaryService.getSummary(NORTH, day);
    expect(observed.autonomy).toBe("observe");
    expect(observed.by_type[0]?.rule_label).toBe(
      "Sorts and logs it; sends nothing",
    );
    expect(observed.by_type[6]?.rule_label).toMatch(/quarantine/);
  });

  it("F1 marks the summary stale in the stale scenario", async () => {
    choose({}, "stale");
    const summary = await emailSummaryService.getSummary(NORTH, "2026-11-18");
    expect(summary.stale?.usual_at).toBe("06:00");
  });
});
// Tests the mock mailboxes and summary services of F1: the mailbox states, the 404, the rule wording and the stale mark.

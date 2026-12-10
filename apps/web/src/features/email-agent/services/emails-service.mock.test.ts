import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { startClockAt } from "@/lib/clock/clock";
import { clockFixtures } from "@/lib/mock/clock.fixtures";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { emailPageSchema } from "../schemas/emails-schema";
import { emailSchema } from "../schemas/email-schema";
import { emailSummarySchema } from "../schemas/email-summary-schema";
import { emailsService, resetMockEmails } from "./emails-service.mock";

const NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const SOUTH = "019a6f21-8e3b-7d14-b6c2-4a9f0e1d7c35";
const DAILY = "019a8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01";
const HELD = "019a8d26-7a8b-7c9d-8e0f-1a2b3c4d5e01";

describe("the mock emails service (F2, F1, F3)", () => {
  beforeEach(() => {
    setMockControls({ ...DEFAULT_CONTROLS, release: "mvp" });
    startClockAt(Date.parse(clockFixtures.referenceMorning));
    resetMockEmails();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.useRealTimers();
  });

  it("lists 60 emails newest first, 50 a page, with the cursor", async () => {
    const first = await emailsService.listEmails(NORTH, {});
    expect(emailPageSchema.safeParse(first).success).toBe(true);
    expect(first.data).toHaveLength(50);
    expect(first.data[0]?.received_at).toBe("2026-11-18T05:37:00Z");
    const times = first.data.map(({ received_at }) => received_at);
    expect([...times].sort().reverse()).toEqual(times);
    const second = await emailsService.listEmails(NORTH, {
      cursor: first.next_cursor ?? "",
    });
    expect(second.data).toHaveLength(10);
    expect(second.next_cursor).toBeNull();
  });

  it("filters by type, by state and by the day received in the workspace zone", async () => {
    const complaints = await emailsService.listEmails(NORTH, {
      type: "complaint",
    });
    expect(
      complaints.data.every(({ email_type }) => email_type === "complaint"),
    ).toBe(true);
    const held = await emailsService.listEmails(NORTH, {
      state: "quarantined",
      day: "2026-11-18",
    });
    expect(held.data.map(({ id }) => id)).toEqual([HELD]);
    const day = await emailsService.listEmails(NORTH, { day: "2026-11-18" });
    expect(day.data).toHaveLength(10);
  });

  it("turns V1's items on only with their flags", async () => {
    const mvp = await emailsService.listEmails(NORTH, {
      state: "waiting",
      day: "2026-11-18",
    });
    expect(mvp.data).toHaveLength(1);
    setMockControls({ ...DEFAULT_CONTROLS, release: "v1" });
    const v1 = await emailsService.listEmails(NORTH, {
      state: "waiting",
      day: "2026-11-18",
    });
    expect(v1.data).toHaveLength(3);
  });

  it("reads one email, held ones with no body and no run", async () => {
    const daily = await emailsService.getEmail(NORTH, DAILY);
    expect(emailSchema.safeParse(daily).success).toBe(true);
    expect(daily.attachments).toHaveLength(4);
    expect(daily.body).not.toBeNull();
    const held = await emailsService.getEmail(NORTH, HELD);
    expect(held.body).toBeNull();
    expect(held.run_id).toBeNull();
    expect(held.hold?.reason).toBe("sender_not_allowed");
  });

  it("counts a day's emails by type and outcome", async () => {
    const summary = await emailsService.getSummary(NORTH, "2026-11-18");
    expect(emailSummarySchema.safeParse(summary).success).toBe(true);
    expect(summary.total).toBe(10);
    expect(summary.outcomes).toEqual({
      sent_on_its_own: 2,
      waiting: 1,
      quarantined: 1,
      failed: 1,
    });
    expect(
      summary.by_type.find(
        ({ email_type }) => email_type === "analysis_request",
      )?.count,
    ).toBe(4);
    const today = await emailsService.getSummary(NORTH);
    expect(today.day).toBe("2026-11-18");
  });

  it("answers 404 for an email that is not there and for another workspace", async () => {
    await expect(
      emailsService.getEmail(NORTH, "019a0000-0000-7000-8000-000000000000"),
    ).rejects.toMatchObject({ kind: "not_found" });
    await expect(emailsService.listEmails(SOUTH, {})).rejects.toMatchObject({
      kind: "not_found",
    });
  });

  it("answers an empty page and 403 under their scenarios", async () => {
    setMockControls({ ...DEFAULT_CONTROLS, scenario: "empty" });
    expect((await emailsService.listEmails(NORTH, {})).data).toEqual([]);
    setMockControls({ ...DEFAULT_CONTROLS, scenario: "no_permission" });
    await expect(emailsService.listEmails(NORTH, {})).rejects.toMatchObject({
      kind: "permission",
    });
  });
});
// Unit tests of the mock emails service: paging, filters, V1 items by flag, one email, a day's summary, 404, 403 and the empty page.

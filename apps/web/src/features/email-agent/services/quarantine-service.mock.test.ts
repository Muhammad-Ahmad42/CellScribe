import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { startClockAt } from "@/lib/clock/clock";
import { clockFixtures } from "@/lib/mock/clock.fixtures";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { HELD_IDS, quarantineFixtures } from "../mocks/quarantine.fixtures";
import {
  quarantinedEmailSchema,
  quarantinePageSchema,
  quarantineReleaseAcceptedSchema,
} from "../schemas/quarantine-schema";
import {
  quarantineService,
  resetMockQuarantine,
} from "./quarantine-service.mock";

const WS = NORTH.id;
const key = (idempotencyKey: string) => ({ idempotencyKey });

describe("F7 · the mock quarantine service", () => {
  beforeEach(() => {
    resetMockQuarantine();
    startClockAt(Date.parse(clockFixtures.referenceMorning));
    setMockControls({
      ...DEFAULT_CONTROLS,
      workspaceId: NORTH.id,
      rolePreset: "workspace_admin",
    });
  });
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it("F7 answers in the shapes the contract names", async () => {
    const page = await quarantineService.list(WS, {});
    expect(quarantinePageSchema.safeParse(page).success).toBe(true);
    expect(page.total).toBe(8);
    for (const { id } of page.data) {
      const detail = await quarantineService.get(WS, id);
      expect(quarantinedEmailSchema.safeParse(detail).success).toBe(true);
    }
    const addresses = quarantineFixtures.details.map(
      ({ from }) => from.address,
    );
    expect(
      addresses.filter(
        (address) => !/(?:@example\.com|\.example)$/.test(address),
      ),
    ).toEqual([]);
  });

  it("F7 takes a released or deleted email off the list", async () => {
    const accepted = await quarantineService.release(
      WS,
      HELD_IDS.lunch,
      key("a"),
    );
    expect(quarantineReleaseAcceptedSchema.safeParse(accepted).success).toBe(
      true,
    );
    await quarantineService.remove(WS, HELD_IDS.alarm, key("b"));
    const page = await quarantineService.list(WS, {});
    expect(page.total).toBe(6);
    const ids = page.data.map(({ id }) => id);
    expect(ids).not.toContain(HELD_IDS.lunch);
    expect(ids).not.toContain(HELD_IDS.alarm);
    expect((await quarantineService.get(WS, HELD_IDS.lunch)).status).toBe(
      "released",
    );
    await expect(
      quarantineService.get(WS, HELD_IDS.alarm),
    ).rejects.toMatchObject({
      status: 404,
    });
  });

  it("F7 replays one key to one answer and refuses a second release", async () => {
    const first = await quarantineService.release(
      WS,
      HELD_IDS.lunch,
      key("same"),
    );
    const replay = await quarantineService.release(
      WS,
      HELD_IDS.lunch,
      key("same"),
    );
    expect(replay).toEqual(first);
    await expect(
      quarantineService.release(WS, HELD_IDS.lunch, key("other")),
    ).rejects.toMatchObject({
      status: 409,
      type: "/problems/quarantine-already-handled",
    });
  });

  it("F7 never releases an infected email", async () => {
    const detail = await quarantineService.get(WS, HELD_IDS.infected);
    expect(detail.allowed_actions).toEqual(["delete"]);
    await expect(
      quarantineService.release(WS, HELD_IDS.infected, key("x")),
    ).rejects.toMatchObject({
      status: 409,
      type: "/problems/quarantine-infected",
    });
  });

  it("F7 never releases an email that was never scanned, but deletes it", async () => {
    quarantineFixtures.details.push(quarantineFixtures.notScanned);
    try {
      resetMockQuarantine();
      const detail = await quarantineService.get(WS, HELD_IDS.notScanned);
      expect(quarantinedEmailSchema.safeParse(detail).success).toBe(true);
      expect(detail.allowed_actions).toEqual(["delete"]);
      expect(detail.withheld_actions).toMatchObject([
        { action: "release", code: "quarantine_not_scanned" },
      ]);
      await expect(
        quarantineService.release(WS, HELD_IDS.notScanned, key("x")),
      ).rejects.toMatchObject({
        status: 409,
        type: "/problems/quarantine-not-scanned",
      });
      await quarantineService.remove(WS, HELD_IDS.notScanned, key("y"));
      const page = await quarantineService.list(WS, {});
      expect(page.data.map(({ id }) => id)).not.toContain(HELD_IDS.notScanned);
    } finally {
      quarantineFixtures.details.pop();
      resetMockQuarantine();
    }
  });

  it("F7 releases the account statement, whose file was scanned", async () => {
    const detail = await quarantineService.get(WS, HELD_IDS.statement);
    expect(detail.allowed_actions).toContain("release");
    const accepted = await quarantineService.release(
      WS,
      HELD_IDS.statement,
      key("z"),
    );
    expect(quarantineReleaseAcceptedSchema.safeParse(accepted).success).toBe(
      true,
    );
  });

  it("F7 pages at 50 and sends text only to those who may release", async () => {
    setMockControls({ variants: { emailAgent: "quarantineLong" } });
    const first = await quarantineService.list(WS, {});
    expect(first.data).toHaveLength(50);
    expect(first.next_cursor).toBe("50");
    const next = await quarantineService.list(WS, { cursor: "50" });
    expect(next.data).toHaveLength(10);
    expect(next.next_cursor).toBeNull();
    setMockControls({ variants: {}, rolePreset: "manager" });
    const seen = await quarantineService.get(WS, HELD_IDS.statement);
    expect(seen.body_text).toBeNull();
    expect(seen.allowed_actions).toEqual([]);
  });
});
// Unit tests of F7's mock service: its shapes, the writes, one key to one answer, and the infected and never scanned refusals.

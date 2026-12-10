import { readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { notificationsService } from "@/features/account/services";
import { approvalsService } from "@/features/approvals/services";
import { CLOCK_FIXTURE_NAMES } from "@/lib/clock/mocks";
import {
  DEFAULT_CONTROLS,
  SCENARIOS,
  setMockControls,
} from "@/lib/mock/controls";
import { EVENTS_FIXTURE_NAMES } from "@/lib/realtime/mocks";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { ROLE_PRESET_NAMES } from "@/lib/session/mocks/role-presets";

import { readToolbarWords } from "./toolbar-words";
import { TOOLBAR_SOURCES, variantsOf } from "./variant-catalog";

afterEach(() => setMockControls(DEFAULT_CONTROLS));

const countWith = async (
  read: () => Promise<{ count: number }>,
  source: string,
  variant?: string,
) => {
  setMockControls({ variants: variant ? { [source]: variant } : {} });
  return (await read()).count;
};

describe("the toolbar's variant catalogue (C1 §6)", () => {
  it("names variants the approvals mock answers to", async () => {
    const read = () => approvalsService.getWaitingCount(NORTH.id);
    expect(variantsOf("approvals")).toEqual(
      expect.arrayContaining(["none", "many"]),
    );
    expect(await countWith(read, "approvals")).toBe(3);
    expect(await countWith(read, "approvals", "none")).toBe(0);
    expect(await countWith(read, "approvals", "many")).toBe(120);
  });

  it("names variants the notifications mock answers to", async () => {
    const read = () => notificationsService.getUnreadCount("ws");
    expect(await countWith(read, "account")).toBe(2);
    expect(await countWith(read, "account", "none")).toBe(0);
  });

  it("offers the problem fixtures to every source that can fail", () => {
    for (const source of TOOLBAR_SOURCES.filter((key) => key !== "events")) {
      expect(variantsOf(source)).toEqual(
        expect.arrayContaining(["timeout", "unavailable", "rateLimited"]),
      );
    }
    expect(variantsOf("events")).toEqual([]);
  });
});

describe("the toolbar's words (messages/en/dev.json)", () => {
  const words = readToolbarWords(
    JSON.parse(
      readFileSync(join(process.cwd(), "messages/en/dev.json"), "utf8"),
    ),
  );
  const named = (map: Record<string, string>, keys: readonly string[]) =>
    keys.filter((key) => !map[key]);

  it("name every role preset, scenario, source, clock and event", () => {
    expect(named(words.roles, ROLE_PRESET_NAMES)).toEqual([]);
    expect(named(words.scenarios, SCENARIOS)).toEqual([]);
    expect(named(words.sources, TOOLBAR_SOURCES)).toEqual([]);
    expect(named(words.clocks, CLOCK_FIXTURE_NAMES)).toEqual([]);
    expect(named(words.eventNames, EVENTS_FIXTURE_NAMES)).toEqual([]);
    expect(named(words.releases, ["mvp", "v1", "v2"])).toEqual([]);
  });

  it("name every fixture variant", () => {
    const all = TOOLBAR_SOURCES.flatMap((source) => variantsOf(source));
    expect(named(words.variants, all)).toEqual([]);
  });
});
// Tests that the toolbar's variants change what the mocks answer, and that dev.json names every choice the toolbar offers.

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { SOUTH } from "@/lib/session/mocks/mock-directory";

import {
  FAILED_LOAD_ID,
  KNOWN_LOAD_IDS,
  loadHealthFixtures,
} from "../mocks/load-health.fixtures";
import { LOAD_ID } from "../mocks/loads.fixtures";
import {
  loadCellPageSchema,
  loadHealthSchema,
  rejectPageSchema,
} from "../schemas/load-health-schema";
import { loadsService } from "./loads-service.mock";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";

const choose = (variant: string | null, more = {}) =>
  setMockControls({
    ...DEFAULT_CONTROLS,
    rolePreset: "engineer",
    variants: variant ? { analyses: variant } : {},
    ...more,
  });

describe("the mock loads service for E4", () => {
  beforeEach(() => choose(null));
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it.each(Object.entries(loadHealthFixtures))(
    "fixture %s parses with the contract's schema",
    (_name, fixture) => {
      expect(loadHealthSchema.safeParse(fixture).success).toBe(true);
    },
  );

  it("reads the 17 Nov load with its files and what the role may do", async () => {
    const load = await loadsService.getLoad(WS, LOAD_ID);
    expect(load.health_score).toBe(92);
    expect(load.files).toHaveLength(5);
    expect(load.allowed_actions).toEqual(["start", "replace"]);
    expect(load.withheld_actions).toEqual([]);
    expect(loadHealthSchema.safeParse(load).success).toBe(true);
  });

  it("withholds start and replace from a viewer with their roles", async () => {
    choose(null, { rolePreset: "viewer" });
    const load = await loadsService.getLoad(WS, LOAD_ID);
    expect(load.allowed_actions).toEqual([]);
    expect(load.withheld_actions.map(({ action }) => action)).toEqual([
      "start",
      "replace",
    ]);
    expect(load.withheld_actions[0]?.required_roles.length).toBeGreaterThan(0);
  });

  it("answers by variant and by the partial scenario", async () => {
    choose("loadFailed");
    expect((await loadsService.getLoad(WS, LOAD_ID)).state).toBe("failed");
    choose("belowThreshold");
    expect((await loadsService.getLoad(WS, LOAD_ID)).health_score).toBe(74);
    choose(null, { scenario: "partial" });
    expect((await loadsService.getLoad(WS, LOAD_ID)).partial).toMatchObject({
      files_loaded: 3,
      files_expected: 4,
    });
  });

  it("does not find an unknown load or a load in another workspace", async () => {
    await expect(
      loadsService.getLoad(WS, "019a0000-0000-7000-8000-000000000000"),
    ).rejects.toMatchObject({ kind: "not_found" });
    await expect(loadsService.getLoad(SOUTH.id, LOAD_ID)).rejects.toMatchObject(
      {
        kind: "not_found",
      },
    );
    expect(KNOWN_LOAD_IDS).toContain(FAILED_LOAD_ID);
  });

  it("lists the 18 cells with findings, sorted, and filters by name", async () => {
    const all = await loadsService.listLoadCells(WS, LOAD_ID, { limit: 25 });
    expect(loadCellPageSchema.safeParse(all).success).toBe(true);
    expect(all.data).toHaveLength(18);
    expect(all.data.slice(0, 2).map(({ name }) => name)).toEqual([
      "NR_0107_2",
      "NR_0233_1",
    ]);
    const some = await loadsService.listLoadCells(WS, LOAD_ID, {
      find: "0233",
    });
    expect(some.data.map(({ name }) => name)).toEqual(["NR_0233_1"]);
  });

  it("pages cells and rejected rows through their cursors", async () => {
    const first = await loadsService.listLoadCells(WS, LOAD_ID, { limit: 10 });
    expect(first.next_cursor).not.toBeNull();
    const second = await loadsService.listLoadCells(WS, LOAD_ID, {
      limit: 10,
      cursor: first.next_cursor ?? undefined,
    });
    expect(second.data).toHaveLength(8);
    expect(second.next_cursor).toBeNull();
    const rows = await loadsService.listLoadRejects(WS, FAILED_LOAD_ID);
    expect(rejectPageSchema.safeParse(rows).success).toBe(true);
    expect([rows.total, rows.data.length]).toEqual([214, 25]);
    const next = await loadsService.listLoadRejects(WS, FAILED_LOAD_ID, {
      cursor: rows.next_cursor ?? undefined,
    });
    expect(next.data[0]?.row).toBe(443);
  });

  it("has no cells for the none variant and fails the cells for cellsFail", async () => {
    choose("cellsNone");
    expect((await loadsService.listLoadCells(WS, LOAD_ID)).data).toEqual([]);
    choose("cellsFail");
    await expect(loadsService.listLoadCells(WS, LOAD_ID)).rejects.toMatchObject(
      {
        status: 503,
      },
    );
  });
});
// Tests of the mock loads reads for E4: fixtures against the schemas, role limits, variants, not found, cells with search and paging.

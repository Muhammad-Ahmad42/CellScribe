import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { loadCellsFixtures } from "../mocks/load-cells.fixtures";
import { loadHealthFixtures } from "../mocks/load-health.fixtures";
import { failedRejects } from "../mocks/load-rejects.fixtures";
import { loadsService } from "./loads-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const LOAD = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
const BASE = `/v1/workspaces/${WS}/loads/${LOAD}`;

describe("the live loads service for E4", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("reads a load and parses it", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: loadHealthFixtures.day17Nov,
    }));
    await expect(loadsService.getLoad(WS, LOAD)).resolves.toEqual(
      loadHealthFixtures.day17Nov,
    );
    expect(adapter.requests[0]?.url).toBe(BASE);
  });

  it("reads cells with the search, the cursor and the limit", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: loadCellsFixtures.findings,
    }));
    await loadsService.listLoadCells(WS, LOAD, {
      find: "NR_01",
      cursor: "abc",
      limit: 25,
    });
    expect(adapter.requests[0]?.url).toBe(`${BASE}/cells`);
    expect(adapter.requests[0]?.params).toMatchObject({
      q: "NR_01",
      cursor: "abc",
      limit: 25,
    });
  });

  it("reads rejected rows by cursor", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: failedRejects }));
    await expect(
      loadsService.listLoadRejects(WS, LOAD, { cursor: "25", limit: 25 }),
    ).resolves.toEqual(failedRejects);
    expect(adapter.requests[0]?.url).toBe(`${BASE}/rejects`);
  });

  it("raises a defect when an answer breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { id: 1 } }));
    await expect(loadsService.getLoad(WS, LOAD)).rejects.toMatchObject({
      kind: "defect",
    });
  });
});
// Tests of the live loads reads for E4: each path and its query, and the contract's check on every answer.

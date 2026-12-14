import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { columnMapsFixtures } from "../mocks/column-maps.fixtures";
import { sourcesFixtures } from "../mocks/data-sources.fixtures";
import { topologyImportsFixtures } from "../mocks/data-sources-imports.fixtures";
import { columnMapService } from "./column-map-service.http";
import { dataSourcesService } from "./data-sources-service.http";
import { dataSourcesImportsService } from "./data-sources-imports-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const SRC = "019a6f31-3c4d-7e5f-8a6b-7c8d9e0f1a23";
const BASE = `/v1/workspaces/${WS}`;
const KEY = "key-1";

describe("the live intake services (J7, J8)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("J7 lists the sources with a limit", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: sourcesFixtures.receiving,
    }));
    await dataSourcesService.list(WS);
    expect(adapter.requests[0]?.url).toBe(`${BASE}/sources`);
    expect(adapter.requests[0]?.params).toMatchObject({ limit: 50 });
  });

  it("J7 patches a source with If-Match and its key", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: sourcesFixtures.receiving.data[0],
    }));
    await dataSourcesService.update(
      WS,
      SRC,
      { paused: true },
      { idempotencyKey: KEY, ifMatch: '"3"' },
    );
    const sent = adapter.requests[0];
    expect(sent?.method).toBe("patch");
    expect(sent?.url).toBe(`${BASE}/sources/${SRC}`);
    expect(sent?.headers.get("If-Match")).toBe('"3"');
    expect(sent?.headers.get("Idempotency-Key")).toBe(KEY);
  });

  it("J7 reads the last site list import with limit 1", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: topologyImportsFixtures.lastImport,
    }));
    await dataSourcesImportsService.latest(WS);
    expect(adapter.requests[0]?.url).toBe(`${BASE}/topology-imports`);
    expect(adapter.requests[0]?.params).toMatchObject({ limit: 1 });
  });

  it("J8 reads a column map and keeps its ETag as the version", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: columnMapsFixtures.huaweiNrDaily,
      headers: { ETag: '"7"' },
    }));
    const read = await columnMapService.get({ workspaceId: WS, sourceId: SRC });
    expect(read.version).toBe('"7"');
    expect(adapter.requests[0]?.url).toBe(`${BASE}/sources/${SRC}/column-map`);
  });

  it("J8 sends the KPI settings to /kpis/settings and PATCHes by slot", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { data: [] } }));
    await columnMapService.listKpis(WS).catch(() => null);
    expect(adapter.requests[0]?.url).toBe(`${BASE}/kpis/settings`);
    await columnMapService
      .saveKpi(WS, 4, { target: 99 }, { idempotencyKey: KEY, ifMatch: '"2"' })
      .catch(() => null);
    const sent = adapter.requests[1];
    expect(sent?.url).toBe(`${BASE}/kpis/4`);
    expect(sent?.headers.get("If-Match")).toBe('"2"');
  });

  it("J8 loads a file again by POST with its key", async () => {
    adapter = installFakeAdapter(() => ({ status: 202, data: {} }));
    await columnMapService
      .reload(WS, "file-1", { idempotencyKey: KEY, ifMatch: null })
      .catch(() => null);
    const sent = adapter.requests[0];
    expect(sent?.method).toBe("post");
    expect(sent?.url).toBe(`${BASE}/files/file-1/loads`);
    expect(sent?.headers.get("Idempotency-Key")).toBe(KEY);
  });
});
// Tests the live sources, site list and column map services: paths, query, If-Match and key headers, and the ETag read.

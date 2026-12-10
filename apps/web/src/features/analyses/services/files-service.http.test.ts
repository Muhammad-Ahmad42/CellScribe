import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { filesFixtures } from "../mocks/files.fixtures";
import {
  groupsFixtures,
  kpisFixtures,
  loadDaysFixtures,
} from "../mocks/start-reads.fixtures";
import { filesService } from "./files-service.http";
import { catalogueService, loadDaysService } from "./start-reads-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const BASE = `/v1/workspaces/${WS}`;
const file = new File(["kpi"], "KPI_NR_17Nov.xlsx");
const KEY = "019a8d10-aaaa-7bbb-8ccc-1d2e3f4a5b6c";

describe("the live files and E2 read services (E2, E3, O11)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("E3 posts one file as multipart with its own key and reads the 202", async () => {
    adapter = installFakeAdapter(() => ({
      status: 202,
      data: filesFixtures.accepted,
    }));
    const answer = await filesService.uploadFile(WS, file, {
      idempotencyKey: KEY,
      replacesLoadId: filesFixtures.loaded.load_id,
    });
    expect(answer).toEqual({
      outcome: "accepted",
      file: filesFixtures.accepted.file,
    });
    const [request] = adapter.requests;
    expect(request?.url).toBe(`${BASE}/files`);
    expect(request?.headers["Idempotency-Key"]).toBe(KEY);
    const body = request?.data as FormData;
    expect(body.get("file")).toBeInstanceOf(File);
    expect(body.get("replaces_load_id")).toBe(filesFixtures.loaded.load_id);
  });

  it("E3 reads a 409 as the duplicate with its earlier file", async () => {
    adapter = installFakeAdapter(() => ({
      status: 409,
      data: {
        type: "/problems/duplicate-file",
        title: "Already loaded",
        status: 409,
        existing: filesFixtures.duplicate,
      },
    }));
    const answer = await filesService.uploadFile(WS, file, {
      idempotencyKey: KEY,
    });
    expect(answer).toEqual({
      outcome: "duplicate",
      existing: filesFixtures.duplicate,
    });
  });

  it("E3 fails a 503 as a server problem, safe to retry with its key", async () => {
    adapter = installFakeAdapter(() => ({ status: 503 }));
    const sending = filesService.uploadFile(WS, file, { idempotencyKey: KEY });
    await expect(sending).rejects.toMatchObject({
      kind: "unavailable",
      safeToRetry: true,
    });
  });

  it("O11 reads a received file by its ID", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: filesFixtures.loaded,
    }));
    await expect(
      filesService.getFile(WS, filesFixtures.loaded.id),
    ).resolves.toEqual(filesFixtures.loaded);
    expect(adapter.requests[0]?.url).toBe(
      `${BASE}/files/${filesFixtures.loaded.id}`,
    );
  });

  it("E2 reads 60 loaded days, the groups and the KPIs", async () => {
    const answers: Record<string, unknown> = {
      [`${BASE}/load-days`]: loadDaysFixtures.recent,
      [`${BASE}/groups`]: groupsFixtures.list,
      [`${BASE}/kpis`]: kpisFixtures.catalogue,
    };
    adapter = installFakeAdapter((request) => ({
      status: 200,
      data: answers[request.url ?? ""],
    }));
    await expect(loadDaysService.listLoadDays(WS)).resolves.toEqual(
      loadDaysFixtures.recent,
    );
    expect(adapter.requests[0]?.params).toEqual({ limit: 60 });
    await expect(catalogueService.listGroups(WS)).resolves.toEqual(
      groupsFixtures.list,
    );
    await expect(catalogueService.listKpis(WS)).resolves.toEqual(
      kpisFixtures.catalogue,
    );
  });

  it("E2 refuses an answer that breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { data: "no" } }));
    await expect(catalogueService.listKpis(WS)).rejects.toMatchObject({
      kind: "defect",
    });
  });
});
// Tests the live files service and E2's reads: multipart with its key, the duplicate, a 503, a file's read, and each read parsed.

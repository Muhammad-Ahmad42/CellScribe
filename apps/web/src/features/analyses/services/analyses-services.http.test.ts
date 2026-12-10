import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { loadsFixtures } from "../mocks/loads.fixtures";
import { networkFixtures } from "../mocks/network.fixtures";
import { runsFixtures } from "../mocks/runs.fixtures";
import { loadsService } from "./loads-service.http";
import { networkService } from "./network-service.http";
import { runsService } from "./runs-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const RUN = "019a8c3a-4e65-7f76-b087-c19daebfc005";

const READS = [
  [
    `/v1/workspaces/${WS}/loads`,
    { limit: 1 },
    loadsFixtures.referenceDay,
    () => loadsService.getLatestLoad(WS),
  ],
  [
    `/v1/workspaces/${WS}/runs/${RUN}`,
    undefined,
    runsFixtures.day17Nov,
    () => runsService.getRun(WS, RUN),
  ],
  [
    `/v1/workspaces/${WS}/kpis/summary`,
    undefined,
    networkFixtures.kpiSummary,
    () => networkService.getKpiSummary(WS),
  ],
  [
    `/v1/workspaces/${WS}/network-health`,
    { days: 14 },
    networkFixtures.networkHealth,
    () => networkService.getNetworkHealth(WS),
  ],
] as const;

describe.each(READS)("the live read of %s", (url, params, answer, read) => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("asks its path and parses the answer", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: answer }));
    await expect(read()).resolves.toEqual(answer);
    expect(adapter.requests[0]?.url).toBe(url);
    expect(adapter.requests[0]?.params).toEqual(params);
  });

  it("raises a defect when the answer breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { data: 1 } }));
    await expect(read()).rejects.toMatchObject({ kind: "defect" });
  });

  it("maps a time-out to an unavailable error with its cause", async () => {
    adapter = installFakeAdapter(() => "timeout");
    await expect(read()).rejects.toMatchObject({
      kind: "unavailable",
      cause: "timeout",
    });
  });
});
// Tests the live analyses services with the fake adapter: each path and parameters, the contract parse and a time-out.

import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { causesFixtures } from "../mocks/causes.fixtures";
import { issuePagesFixtures } from "../mocks/issue-pages.fixtures";
import { causesService } from "./causes-service.http";
import { issuesService } from "./issues-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const BASE = `/v1/workspaces/${WS}`;

describe("the live issue reads (D1, E6, D4)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("E6 lists issues with the day, run, severity and one per episode", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: issuePagesFixtures.run17Nov,
    }));
    await issuesService.listIssues(WS, {
      day: "2026-11-17",
      runId: "run-1",
      severity: "critical",
      onePerEpisode: true,
      limit: 25,
    });
    expect(adapter.requests[0]?.url).toBe(`${BASE}/issues`);
    expect(adapter.requests[0]?.params).toMatchObject({
      day: "2026-11-17",
      run_id: "run-1",
      severity: "critical",
      one_per_episode: "true",
      limit: "25",
    });
  });

  it("D4 reads the causes with the largest page", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: causesFixtures.exportCauses,
    }));
    await causesService.listCauses(WS);
    expect(adapter.requests[0]?.url).toBe(`${BASE}/causes`);
    expect(adapter.requests[0]?.params).toMatchObject({ limit: 200 });
  });
});
// Tests the live issues and causes reads: the path and every query name the API takes.

import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import {
  reportPageOf,
  reportReadOf,
  reportsFixtures,
} from "../mocks/reports.fixtures";
import { reportsService } from "./reports-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const REPORT = reportsFixtures.latestDaily.id;

describe("reportsService (http)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("reads the newest report and one report from their paths", async () => {
    const page = reportPageOf(reportsFixtures.latestDaily);
    const one = reportReadOf(reportsFixtures.built);
    adapter = installFakeAdapter((request) => ({
      status: 200,
      data: request.url?.endsWith("/reports") ? page : one,
    }));
    await expect(reportsService.getLatestReport(WS)).resolves.toEqual(page);
    await expect(reportsService.getReport(WS, REPORT)).resolves.toEqual(one);
    expect(adapter.requests[0]?.params).toEqual({ limit: 1 });
    expect(adapter.requests[1]?.url).toBe(
      `/v1/workspaces/${WS}/reports/${REPORT}`,
    );
  });

  it("asks for the file in its format and names it from the answer", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: new Blob(["x"]),
      headers: {
        "content-disposition":
          'attachment; filename="Daily KPI report 17 Nov.pdf"',
      },
    }));
    const file = await reportsService.downloadFile(WS, REPORT, "pdf");
    expect(file.name).toBe("Daily KPI report 17 Nov.pdf");
    expect(adapter.requests[0]?.params).toEqual({ format: "pdf" });
  });

  it("keeps a refused download's problem: its type, trace and roles (F1)", async () => {
    const problem = (body: object) =>
      new Blob([JSON.stringify(body)], { type: "application/problem+json" });
    const trace_id = "4bf92f3577b34da6a3ce929d0e0e4736";
    adapter = installFakeAdapter((request) =>
      request.params?.theme !== "dark"
        ? {
            status: 422,
            data: problem({
              type: "/problems/export-too-large",
              title: "Too large",
              status: 422,
              trace_id,
            }),
          }
        : {
            status: 403,
            data: problem({
              type: "/problems/forbidden",
              title: "Forbidden",
              status: 403,
              trace_id,
              required_roles: ["Reviewer"],
            }),
          },
    );
    await expect(
      reportsService.downloadFile(WS, REPORT, "pdf"),
    ).rejects.toMatchObject({
      type: "/problems/export-too-large",
      traceId: trace_id,
    });
    await expect(
      reportsService.downloadFile(WS, REPORT, "pdf", { theme: "dark" }),
    ).rejects.toMatchObject({
      kind: "permission",
      requiredRoles: ["Reviewer"],
    });
  });

  it("takes the sent file name only when it ends in the format, without hidden marks", async () => {
    const named = (name: string) => () => ({
      status: 200,
      data: new Blob(["x"]),
      headers: { "content-disposition": `attachment; filename="${name}"` },
    });
    adapter = installFakeAdapter(named("report.exe"));
    expect((await reportsService.downloadFile(WS, REPORT, "pdf")).name).toBe(
      "report.pdf",
    );
    adapter.restore();
    adapter = installFakeAdapter(named("North\u202E17 Nov.pdf"));
    expect((await reportsService.downloadFile(WS, REPORT, "pdf")).name).toBe(
      "North17 Nov.pdf",
    );
  });

  it("asks the API for an Excel file and lets its refusal through", async () => {
    adapter = installFakeAdapter(() => ({
      status: 422,
      data: { type: "/problems/validation" },
    }));
    await expect(
      reportsService.downloadFile(WS, REPORT, "xlsx"),
    ).rejects.toBeDefined();
    expect(adapter.requests).toHaveLength(1);
  });

  it("raises a defect when the report breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { id: 1 } }));
    await expect(reportsService.getReport(WS, REPORT)).rejects.toMatchObject({
      kind: "defect",
    });
  });
});
// Tests the live reports service with the fake adapter: its paths, the file's format and name, and the contract parse.

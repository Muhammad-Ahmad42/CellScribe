import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { SOUTH } from "@/lib/session/mocks/mock-directory";

import { reportPageOf, reportsFixtures } from "../mocks/reports.fixtures";
import { reportPageSchema, reportSchema } from "../schemas/report-schema";
import { reportsService } from "./reports-service.mock";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const REPORT = reportsFixtures.latestDaily.id;

describe("the report fixtures", () => {
  it.each(Object.entries(reportsFixtures))("%s parses", (_name, fixture) => {
    expect(reportSchema.safeParse(fixture).success).toBe(true);
  });

  it("a page of them parses, with its checked_at", () => {
    const page = reportPageOf(reportsFixtures.latestDaily);
    expect(reportPageSchema.safeParse(page).success).toBe(true);
  });
});

describe("reportsService (mock)", () => {
  beforeEach(() => setMockControls(DEFAULT_CONTROLS));
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it("answers the sent daily report, and none in the empty scenario", async () => {
    const page = await reportsService.getLatestReport(WS);
    expect(page.data[0]?.title).toBe("Daily KPI report · 17 Nov");
    setMockControls({ scenario: "empty" });
    expect((await reportsService.getLatestReport(WS)).data).toEqual([]);
  });

  it("follows each sending-state variant", async () => {
    setMockControls({ variants: { reports: "heldForApproval" } });
    expect((await reportsService.getReport(WS, REPORT)).status).toBe(
      "waiting_for_approval",
    );
    setMockControls({ variants: { reports: "sendFailed" } });
    expect((await reportsService.getReport(WS, REPORT)).failed_at).toBe(
      "2026-11-18T04:05:00Z",
    );
  });

  it("answers 404 in another workspace, the empty scenario included, and for another report", async () => {
    const gone = { kind: "not_found", status: 404 };
    for (const scenario of ["default", "empty"] as const) {
      setMockControls({ scenario });
      for (const ask of [
        () => reportsService.getLatestReport(SOUTH.id),
        () => reportsService.getReport(SOUTH.id, REPORT),
        () => reportsService.downloadFile(SOUTH.id, REPORT, "pdf"),
        () => reportsService.getReport(WS, "another-report"),
      ]) {
        await expect(ask()).rejects.toMatchObject(gone);
      }
    }
  });

  it("gives a small file, or a time-out for the downloadFails variant", async () => {
    const file = await reportsService.downloadFile(WS, REPORT, "pdf");
    expect(file.name).toBe("Daily KPI report 17 Nov.pdf");
    expect(file.blob.type).toBe("application/pdf");
    setMockControls({ variants: { reports: "downloadFails" } });
    await expect(
      reportsService.downloadFile(WS, REPORT, "xlsx"),
    ).rejects.toMatchObject({ kind: "unavailable", cause: "timeout" });
  });
});
// Tests the report fixtures against their schemas and the mock reports service: the list, variants, files and other workspaces.

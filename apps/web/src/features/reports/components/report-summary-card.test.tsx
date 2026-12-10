import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { appError } from "@/lib/errors";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { REPORT_ID } from "../mocks/reports.fixtures";
import {
  holdReferenceMorning,
  renderInPage,
  settled,
  testReportsWords,
  WS,
} from "../mocks/reports-test-kit";
import { reportsService } from "../services";
import { OpenReportLink } from "./open-report-link";
import { ReportHeaderActions } from "./report-header-actions-chunk";
import { ReportSummaryCard } from "./report-summary-card-chunk";

const words = testReportsWords();
const access = testAccessWords();
const part = { workspaceId: WS, words, access };

const report = () => screen.getByRole("region", { name: "The report" });

function pillWith(text: string) {
  return within(report()).getAllByText(text)[0];
}

describe("E6's report card", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it.each([
    [null, "Sent 07:00", null],
    ["generating", "Building", "The report is being built."],
    ["built", "Not sent yet", null],
    [
      "heldForApproval",
      "Waiting for review",
      "Waiting for the assigned reviewer since 06:52",
    ],
    ["sendFailed", "Not sent", "Delivery failed at 07:05."],
    ["dataChanged", "Sent 07:00", "Data changed after sending"],
  ])(
    "E6 shows the report's state: %s shows its pill and line",
    async (variant, pill, line) => {
      if (variant) setMockControls({ variants: { reports: variant } });
      renderInPage(<ReportSummaryCard {...part} reportId={REPORT_ID} />);
      await screen.findByText("Daily KPI report · 17 Nov");
      expect(pillWith(pill)?.querySelector("svg")).not.toBeNull();
      if (line) expect(within(report()).getByText(line)).toBeInTheDocument();
      expect(report()).toHaveTextContent("To the Optimisation team");
      expect(report()).toHaveTextContent("Issues in it31");
      expect(report()).toHaveTextContent("Approved notes9");
      expect(report()).toHaveTextContent('Marked "pending review"6');
    },
  );

  it("E6 shows the report's state: without a report it says so, with no buttons", async () => {
    const read = vi.spyOn(reportsService, "getReport");
    renderInPage(<ReportSummaryCard {...part} reportId={null} />);
    await screen.findByText("No report for this analysis.");
    expect(within(report()).queryByRole("button")).toBeNull();
    expect(within(report()).queryByRole("link")).toBeNull();
    expect(read).not.toHaveBeenCalled();
  });

  it("waits with its skeleton until the run names its report", async () => {
    renderInPage(<ReportSummaryCard {...part} reportId={undefined} />);
    await waitFor(() => expect(report()).toHaveAttribute("aria-busy", "true"));
    await settled();
    expect(report()).toHaveAttribute("aria-busy", "true");
    expect(report()).not.toHaveTextContent("No report");
  });

  it("shows its own error, and Retry fills it", async () => {
    vi.spyOn(reportsService, "getReport").mockRejectedValueOnce(
      appError("unavailable", { cause: "network" }),
    );
    renderInPage(<ReportSummaryCard {...part} reportId={REPORT_ID} />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load the report");
    expect(alert).toHaveTextContent("The connection dropped.");
    await userEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    await screen.findByText("Sent 07:00");
  });

  it("gives E6's header its download and its link to G2", async () => {
    renderInPage(<ReportHeaderActions {...part} reportId={REPORT_ID} />);
    expect(
      await screen.findByRole("button", { name: "Download Excel" }),
    ).toBeEnabled();
    expect(
      screen.getByRole("link", { name: "Open the report" }),
    ).toHaveAttribute("href", `/w/${WS}/reports/${REPORT_ID}`);
  });

  it("gives an empty run's issues card its link to G2", async () => {
    renderInPage(
      <OpenReportLink workspaceId={WS} reportId={REPORT_ID} words={words} />,
    );
    expect(
      await screen.findByRole("link", { name: "Open the report" }),
    ).toHaveAttribute("href", `/w/${WS}/reports/${REPORT_ID}`);
  });

  it("is not rendered without reports.read", async () => {
    setMockControls({ rolePreset: "care_agent" });
    renderInPage(
      <>
        <OpenReportLink workspaceId={WS} reportId={REPORT_ID} words={words} />
        <ReportHeaderActions {...part} reportId={REPORT_ID} />
        <ReportSummaryCard {...part} reportId={REPORT_ID} />
      </>,
    );
    expect(await settled()).toBeEmptyDOMElement();
  });
});
// Tests E6's report card and header actions: each status's pill and line, no report, waiting, its error and Retry, and access.

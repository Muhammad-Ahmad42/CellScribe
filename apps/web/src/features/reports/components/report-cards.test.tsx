import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { ToasterHost } from "@/components/feedback/toaster-host";
import { appError } from "@/lib/errors";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import { REPORT_ID } from "../mocks/reports.fixtures";
import {
  holdReferenceMorning,
  holdWithout,
  renderInPage,
  settled,
  testReportsWords,
  Toggled,
  WS,
} from "../mocks/reports-test-kit";
import { reportsService } from "../services";
import { LatestReportCard } from "./latest-report-card-chunk";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => "/",
}));

const words = testReportsWords();
const access = testAccessWords();
const card = (
  <LatestReportCard workspaceId={WS} words={words} access={access} />
);
const withToasts = (
  <>
    {card}
    <ToasterHost label="Message" regionLabel="Messages" />
  </>
);

const event = (type: "approval.decided" | "report.sent") => ({
  type,
  resource_type: null,
  resource_id: REPORT_ID,
  version: "1",
});

describe("D1's latest report card", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
    URL.createObjectURL = vi.fn(() => "blob:demo");
    URL.revokeObjectURL = vi.fn();
    Element.prototype.hasPointerCapture ??= () => false;
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("shows the report with its next send, sending line and Preview to G2", async () => {
    renderInPage(card);
    await screen.findByText("Sent 07:00 to the Optimisation team");
    expect(screen.getByText("Next: tomorrow 07:00")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Preview" })).toHaveAttribute(
      "href",
      `/w/${WS}/reports/${REPORT_ID}`,
    );
  });

  it("D1 downloads the latest report: Excel and PDF each with their toast", async () => {
    renderInPage(withToasts);
    const load = vi.spyOn(reportsService, "downloadFile");
    await userEvent.click(
      await screen.findByRole("button", { name: "Download Excel" }),
    );
    await screen.findByText("Excel downloaded · Daily KPI report · 17 Nov");
    await userEvent.click(screen.getByRole("button", { name: "Download PDF" }));
    await screen.findByText("PDF downloaded · Daily KPI report · 17 Nov");
    expect(load.mock.calls.map((call) => call[2])).toEqual(["xlsx", "pdf"]);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(2);
  });

  it("D1 downloads the latest report: a failure shows the alert toast, and Retry downloads", async () => {
    vi.spyOn(reportsService, "downloadFile").mockRejectedValueOnce(
      appError("unavailable", { cause: "timeout" }),
    );
    renderInPage(withToasts);
    await userEvent.click(
      await screen.findByRole("button", { name: "Download Excel" }),
    );
    await screen.findByText(
      "Couldn't download the Excel file. The request timed out. Nothing was lost.",
    );
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText("Excel downloaded · Daily KPI report · 17 Nov");
  });

  it.each([
    ["heldForApproval", "Waiting for the assigned reviewer since 06:52"],
    ["sendFailed", "Not sent. Delivery failed at 07:05."],
    ["dataChanged", "Data changed after sending"],
    ["generating", "The report is being built."],
    ["built", "Not sent yet"],
  ])("shows the report's sending state: %s", async (variant, line) => {
    setMockControls({ variants: { reports: variant } });
    renderInPage(card);
    expect(await screen.findByText(line)).toBeInTheDocument();
  });

  it("shows the empty card with Open schedules", async () => {
    setMockControls({ scenario: "empty" });
    renderInPage(card);
    await userEvent.click(
      await screen.findByRole("button", { name: "Open schedules" }),
    );
    expect(push).toHaveBeenCalledWith(`/w/${WS}/settings/schedules`);
  });

  it("shows the empty card without Open schedules to a person without schedules.read", async () => {
    setMockControls({ scenario: "empty" });
    holdWithout("schedules.read");
    renderInPage(card);
    await screen.findByText("No report yet");
    expect(screen.queryByRole("button", { name: "Open schedules" })).toBeNull();
  });

  it("D1 keeps the page working when one card fails: the report's Retry fills it", async () => {
    vi.spyOn(reportsService, "getLatestReport").mockRejectedValueOnce(
      appError("unavailable", { cause: "server" }),
    );
    renderInPage(card);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load the latest report");
    await userEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    await screen.findByText("Sent 07:00 to the Optimisation team");
  });

  it("D1 shows only the cards the person may see: no report card without reports.read", async () => {
    setMockControls({ rolePreset: "care_agent" });
    const read = vi.spyOn(reportsService, "getLatestReport");
    renderInPage(card);
    expect(await settled()).toBeEmptyDOMElement();
    expect(read).not.toHaveBeenCalled();
  });

  it("D1 refreshes one card per live event: the report follows report events, not approvals", async () => {
    const read = vi.spyOn(reportsService, "getLatestReport");
    renderInPage(card);
    await screen.findByText("Sent 07:00 to the Optimisation team");
    emitMockLiveEvent(event("approval.decided"));
    await settled();
    expect(read).toHaveBeenCalledTimes(1);
    emitMockLiveEvent(event("report.sent"));
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
  });

  it("shows a report sent elsewhere when the page is opened again", async () => {
    renderInPage(<Toggled>{card}</Toggled>);
    await screen.findByText("Sent 07:00 to the Optimisation team");
    const toggle = screen.getByRole("button", { name: "toggle" });
    await userEvent.click(toggle);
    const read = vi.spyOn(reportsService, "getLatestReport");
    await userEvent.click(toggle);
    await waitFor(() => expect(read).toHaveBeenCalledTimes(1));
  });
});
// Tests D1's latest report card: its states, downloads with their toasts and Retry, errors, access, live events and a reopened page.

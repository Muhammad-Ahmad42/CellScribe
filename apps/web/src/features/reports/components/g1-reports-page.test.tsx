import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { reportListItems } from "../mocks/report-list.fixtures";
import {
  holdReferenceMorning,
  listPageOf,
  renderWithUrl,
  testListWords,
  testNewReportWords,
  WS,
} from "../mocks/report-list-test-kit";
import { reportsService } from "../services";
import { ReportsPage } from "./reports-page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const WAIT = { timeout: 4000 };

function open(search = "") {
  const urls: string[] = [];
  renderWithUrl(
    <ReportsPage
      workspaceId={WS}
      words={testListWords()}
      newWords={testNewReportWords()}
      access={testAccessWords()}
    />,
    { search, onUrlUpdate: ({ queryString }) => urls.push(queryString) },
  );
  return { urls, user: userEvent.setup() };
}

const table = () => screen.findByRole("table", {}, WAIT);
const row = async (title: string) =>
  within(await table())
    .getByRole("link", { name: title })
    .closest("tr") as HTMLElement;

describe("G1 · Reports", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("G1 lists reports with their period, groups, data health and state", async () => {
    open();
    const daily = await row("Daily KPI report · 17 Nov");
    for (const text of [
      "Daily · to the Optimisation team",
      "17 Nov",
      "All cells",
      "92 of 100",
      "Sent 07:00",
    ]) {
      expect(daily).toHaveTextContent(text);
    }
    const generating = await row("On-demand report · 10 to 16 Nov");
    expect(generating).toHaveTextContent("North cluster, Central");
    expect(generating).toHaveTextContent("Generating");
    expect(await row("Weekly KPI report · week 46")).toHaveTextContent(
      "9 to 15 NovAll cells90 of 100Sent 16 Nov · 07:00",
    );
    expect(await row("Monthly KPI report · October 2026")).toHaveTextContent(
      "Oct 2026",
    );
    expect(
      await screen.findByText("Times in Asia/Riyadh · UTC+03:00"),
    ).toBeVisible();
  });

  it("G1 shows each report state", async () => {
    open();
    const ready = await row("On-demand report · 17 Nov");
    expect(ready).toHaveTextContent("On demand · no recipients");
    expect(ready).toHaveTextContent("12 cells");
    expect(ready).toHaveTextContent("Ready");
    const failed = await row("Daily KPI report · 14 Nov");
    expect(failed).toHaveTextContent("Not sent");
    expect(await row("Daily KPI report · 9 Nov")).toHaveTextContent(
      "Build failed",
    );
    expect(await row("Daily KPI report · 12 Nov")).toHaveTextContent(
      "Data changed after sending",
    );
  });

  it("G1 shows a dash with its reason and the partial mark", async () => {
    setMockControls({ scenario: "partial" });
    open();
    const build = await row("Daily KPI report · 9 Nov");
    expect(
      within(build).getByRole("img", {
        name: "Data health not scored: the report couldn't be built",
      }),
    ).toBeInTheDocument();
    expect(build).not.toHaveTextContent("0 of 100");
    expect(await row("Daily KPI report · 15 Nov")).toHaveTextContent(
      "3 of 4 files",
    );
  });

  it("G1 pages through reports with the cursor", async () => {
    const list = vi
      .spyOn(reportsService, "listReports")
      .mockResolvedValueOnce(
        listPageOf(reportListItems.slice(0, 50), { next_cursor: "c1" }),
      )
      .mockResolvedValueOnce(listPageOf(reportListItems.slice(50)));
    const { user } = open();
    await table();
    expect(screen.getByText("Showing 50 reports")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Show more reports" }));
    await screen.findByText("Showing 76 reports", {}, WAIT);
    expect(list).toHaveBeenLastCalledWith(
      WS,
      expect.objectContaining({ cursor: "c1" }),
    );
  });

  it("G1 writes its filters to the address", async () => {
    const { urls, user } = open();
    await table();
    await user.click(screen.getByRole("combobox", { name: "State" }));
    await user.click(await screen.findByRole("option", { name: "Failed" }));
    await user.click(screen.getByRole("button", { name: "Kind" }));
    await user.click(
      await screen.findByRole("menuitemcheckbox", { name: "On demand" }),
    );
    await user.keyboard("{Escape}");
    expect(screen.getByRole("combobox", { name: "State" })).toHaveTextContent(
      "Failed",
    );
    expect(urls.at(-1)).toBe("?state=failed&kind=on-demand");
    const clear = await screen.findAllByRole("button", {
      name: "Clear the filters",
    });
    await user.click(clear[0]!);
    expect(urls.at(-1)).toBe("");
  });

  it("G1 shows the stale banner", async () => {
    setMockControls({ scenario: "stale" });
    open();
    const banner = await screen.findByText("Stale data.", {}, WAIT);
    expect(banner.parentElement).toHaveTextContent(
      "Last file 17 Nov · 06:12, usual time 06:00; the report will be late.",
    );
  });
});
// Tests of G1: its rows, states, paging, filters in the address, stale banner and header actions.

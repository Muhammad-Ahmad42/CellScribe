import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import {
  holdReferenceMorning,
  pageOf,
  renderWithUrl,
  settled,
  testRunsWords,
  WS,
} from "../mocks/runs-test-kit";
import { runListItems } from "../mocks/run-list.fixtures";
import { runsService } from "../services";
import { RunsPage } from "./runs-page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const words = testRunsWords();
const access = testAccessWords();
const WAIT = { timeout: 4000 };

function open(search = "") {
  const urls: string[] = [];
  renderWithUrl(<RunsPage workspaceId={WS} words={words} access={access} />, {
    search,
    onUrlUpdate: ({ queryString }) => urls.push(queryString),
  });
  return { urls };
}

const fifty = () =>
  Array.from({ length: 50 }, (_, index) => ({
    ...runListItems[1]!,
    id: `019a8d10-0000-7000-8000-${String(index).padStart(12, "0")}`,
  }));

const live = () =>
  within(screen.getByRole("region", { name: "Runs" })).getByRole("status");

const table = () => screen.findByRole("table", {}, WAIT);
const row = async (label: string) =>
  within(await table())
    .getByRole("link", { name: label })
    .closest("tr") as HTMLElement;

describe("E1 · Analyses", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("E1 lists runs with their trigger, files, data health, issues and state", async () => {
    open();
    const daily = await row("Daily load · 17 Nov");
    for (const text of [
      "All cells · all KPIs",
      "Scheduled",
      "4 files",
      "92 of 100",
      "31",
      "4 critical · 11 major · 16 minor",
      "Done",
    ]) {
      expect(daily).toHaveTextContent(text);
    }
    const adHoc = await row("Ad hoc analysis · 18 Nov");
    expect(adHoc).toHaveTextContent("North cluster · 214 cells · 3 KPIs");
    expect(adHoc).toHaveTextContent("By hand");
    expect(adHoc).toHaveTextContent("08:20");
    expect(adHoc).toHaveTextContent("Running");
    expect(daily).toHaveTextContent("06:12");
    expect(await row("Daily load · 9 Nov")).toHaveTextContent("10 Nov · 06:12");
    expect(screen.getByText("Times in Asia/Riyadh · UTC+03:00")).toBeVisible();
  });

  it("E1 shows a dash with its reason for a missing figure", async () => {
    open();
    const adHoc = await row("Ad hoc analysis · 18 Nov");
    const dashes = within(adHoc).getAllByRole("img");
    expect(dashes.map((each) => each.getAttribute("aria-label"))).toEqual([
      "Data health not scored yet",
      "Issues found not ranked yet",
    ]);
    const failed = await row("Daily load · 9 Nov");
    expect(failed).toHaveTextContent("Failed");
    expect(
      within(failed).getByRole("img", {
        name: "Data health not scored: a file couldn't be read",
      }),
    ).toBeInTheDocument();
    expect(failed).toHaveTextContent("4 files——Failed");
  });

  it("E1 marks a run with missing files", async () => {
    open();
    const email = await row("Daily load · 15 Nov");
    expect(email).toHaveTextContent("From an email");
    expect(email).toHaveTextContent("3 of 4 files");
    expect(email.querySelector("svg")).not.toBeNull();
  });

  it("E1 pages through runs with the cursor", async () => {
    const list = vi
      .spyOn(runsService, "listRuns")
      .mockResolvedValueOnce(pageOf(fifty(), { next_cursor: "c1" }))
      .mockResolvedValueOnce(pageOf(runListItems));
    const user = userEvent.setup();
    open();
    await table();
    expect(screen.getByText("Showing 50 runs")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Show more runs" }));
    await screen.findByText("Showing 56 runs", {}, WAIT);
    expect(list).toHaveBeenLastCalledWith(
      WS,
      expect.objectContaining({ cursor: "c1" }),
    );
    expect(screen.queryByRole("button", { name: "Show more runs" })).toBeNull();
  });

  it("E1 says when more runs fail to load and keeps the rows", async () => {
    vi.spyOn(runsService, "listRuns")
      .mockResolvedValueOnce(pageOf(fifty(), { next_cursor: "c1" }))
      .mockRejectedValueOnce(new Error("down"));
    const user = userEvent.setup();
    open();
    await table();
    await user.click(screen.getByRole("button", { name: "Show more runs" }));
    expect(
      await screen.findByText("Couldn't load more runs", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(51);
  });

  it("E1 shows the stale banner", async () => {
    vi.spyOn(runsService, "listRuns").mockResolvedValue(
      pageOf(runListItems, {
        stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
      }),
    );
    open();
    const banner = await screen.findByText("Stale data.", {}, WAIT);
    expect(banner.parentElement).toHaveTextContent(
      "Last file 17 Nov · 06:12, usual time 06:00; the report will be late.",
    );
  });

  it("E1 explains Start analysis for a role that cannot run", async () => {
    const reason = "Engineers and workspace admins can start an analysis";
    vi.spyOn(runsService, "listRuns").mockResolvedValue(
      pageOf(runListItems, {
        allowed_actions: [],
        withheld_actions: [
          {
            action: "start",
            code: "missing_capability",
            reason,
            required_roles: ["engineer", "workspace_admin"],
          },
        ],
      }),
    );
    open();
    await table();
    const start = screen.getByRole("button", { name: "Start analysis" });
    expect(start).toHaveAttribute("aria-disabled", "true");
    expect(start).toHaveAccessibleDescription(reason);
    start.focus();
    expect(start).toHaveFocus();
  });

  it("E1 opens Start analysis at E2 when the list allows it", async () => {
    open();
    await table();
    expect(
      screen.getByRole("link", { name: "Start analysis" }),
    ).toHaveAttribute("href", `/w/${WS}/analyses/new`);
  });

  it("E1 opens a run at its progress or its results", async () => {
    open();
    const hrefs = async (label: string) =>
      (await row(label)).querySelector("a")?.getAttribute("href");
    expect(await hrefs("Ad hoc analysis · 18 Nov")).toMatch(/\/progress$/);
    expect(await hrefs("Daily load · 9 Nov")).toMatch(/\/progress$/);
    expect(await hrefs("Daily load · 17 Nov")).not.toMatch(/progress/);
    expect(await hrefs("Daily load · 16 Nov")).not.toMatch(/progress/);
  });

  it("E1 refreshes a running row on live events and announces its end once", async () => {
    const [running, ...rest] = runListItems;
    const ended = {
      ...running!,
      state: "done" as const,
      finished_at: "2026-11-18T05:30:00Z",
    };
    const list = vi
      .spyOn(runsService, "listRuns")
      .mockResolvedValueOnce(pageOf([running!, ...rest]))
      .mockResolvedValue(pageOf([ended, ...rest]));
    open();
    await table();
    expect(live()).toHaveTextContent("");
    act(() =>
      emitMockLiveEvent({
        type: "job.progress",
        resource_type: "run",
        resource_id: running!.id,
        version: "2",
      }),
    );
    await waitFor(
      () => expect(list.mock.calls.length).toBeGreaterThan(1),
      WAIT,
    );
    await settled();
    expect(await row("Ad hoc analysis · 18 Nov")).toHaveTextContent("Done");
    expect(live()).toHaveTextContent("Ad hoc analysis · 18 Nov done");
  });
});
// Unit tests of E1's runs list: rows, dashes, missing files, paging, banners, Start analysis, links and live updates.

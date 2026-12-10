import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { runsService } from "@/features/analyses/services";

import {
  chooseHealth,
  LOAD_ID,
  openHealth,
  WS,
} from "../mocks/load-health-test-kit";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ ...router, replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const RUN = "019a8c3a-4e65-7f76-b087-c19daebfc005";
const access = testAccessWords();

const ready = () =>
  screen.findByRole("heading", { name: /^Data health check/, level: 1 }, WAIT);

describe("E4 · Data health check actions", () => {
  beforeEach(() => {
    router.push.mockClear();
    chooseHealth();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("E4 shows rejected rows and blocks a file that couldn't be read", async () => {
    chooseHealth({ variant: "loadFailed" });
    const { user } = openHealth();
    const alert = await screen.findByRole("alert", {}, WAIT);
    expect(alert).toHaveTextContent(
      "KPI_NR_17Nov-bad-rows.xlsx couldn't be read.",
    );
    expect(alert).toHaveTextContent("214 rows were rejected");
    expect(
      within(alert).getByRole("link", {
        name: "Open file formats and mapping",
      }),
    ).toBeVisible();
    const rows = within(
      screen.getByRole("table", {
        name: "Rejected rows of KPI_NR_17Nov-bad-rows.xlsx",
      }),
    );
    expect(rows.getByText("418")).toBeVisible();
    expect(rows.getAllByText("DL throughput").length).toBeGreaterThan(0);
    expect(screen.getByText("Showing 25 of 214")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Show more rows" }));
    await screen.findByText("Showing 50 of 214", {}, WAIT);
    const primary = screen.getByRole("button", {
      name: "Continue to analysis",
    });
    expect(primary).toHaveAttribute("aria-disabled", "true");
    expect(primary).toHaveAccessibleDescription(
      "Fix or replace the file first",
    );
  });

  it("E4 leaves cells out of the next analysis", async () => {
    const written: string[] = [];
    const { user } = openHealth("", {
      onUrlUpdate: ({ searchParams }) => written.push(searchParams.toString()),
    });
    await ready();
    const box = (
      await screen.findAllByRole(
        "checkbox",
        { name: "Include NR_0107_2 in the analysis" },
        WAIT,
      )
    )[0];
    if (!box) throw new Error("No checkbox");
    expect(box).toBeChecked();
    await user.click(box);
    expect(box).not.toBeChecked();
    expect(
      screen.getByText("1 cell left out of the next analysis"),
    ).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(
      "NR_0107_2 left out of the next analysis",
    );
    await user.click(screen.getByRole("button", { name: "Include them all" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Every cell is back in the analysis",
    );
    expect(written).toEqual(["exclude=4107", ""]);
  });

  it("E4 sends the cells left out when it continues to analysis", async () => {
    chooseHealth({ variant: "notAnalysed" });
    const start = vi.spyOn(runsService, "startRuns");
    const { user } = openHealth("?exclude=4107,4233");
    await ready();
    await screen.findByText("2 cells left out of the next analysis", {}, WAIT);
    await user.click(
      await screen.findByRole("button", { name: "Continue to analysis" }),
    );
    await waitFor(() => expect(router.push).toHaveBeenCalled(), WAIT);
    const [, request, options] = start.mock.calls[0] ?? [];
    expect(request).toMatchObject({
      first_day: "2026-11-17",
      last_day: "2026-11-17",
      cells: { kind: "all" },
      excluded_cell_ids: [4107, 4233],
      kpi_slots: null,
    });
    expect(options?.idempotencyKey).toEqual(expect.any(String));
    expect(router.push).toHaveBeenCalledWith(
      expect.stringMatching(
        new RegExp(`^/w/${WS}/analyses/[0-9a-f-]+/progress$`),
      ),
    );
  });

  it("E4 offers the results of analysed days", async () => {
    chooseHealth({ variant: "notAnalysed" });
    const first = openHealth();
    await ready();
    expect(
      await screen.findByRole("button", { name: "Continue to analysis" }),
    ).toBeVisible();
    first.unmount();
    chooseHealth();
    const second = openHealth();
    await ready();
    expect(screen.getByRole("link", { name: "Open results" })).toHaveAttribute(
      "href",
      `/w/${WS}/analyses/${RUN}`,
    );
    second.unmount();
    openHealth("?exclude=4107");
    expect(
      await screen.findByRole("link", { name: "Start a new analysis" }, WAIT),
    ).toHaveAttribute(
      "href",
      `/w/${WS}/analyses/new?first_day=2026-11-17&last_day=2026-11-17&exclude=4107`,
    );
  });

  it("E4 opens the progress of days still being analysed", async () => {
    chooseHealth({ variant: "running" });
    openHealth();
    expect(
      await screen.findByRole("link", { name: "Open analysis progress" }, WAIT),
    ).toHaveAttribute("href", `/w/${WS}/analyses/${RUN}/progress`);
  });

  it("E4 returns to Start analysis when opened from it", async () => {
    openHealth("?from=new-analysis&exclude=4233");
    expect(
      await screen.findByRole("link", { name: "Continue to analysis" }, WAIT),
    ).toHaveAttribute(
      "href",
      `/w/${WS}/analyses/new?first_day=2026-11-17&last_day=2026-11-17&exclude=4233`,
    );
  });

  it("E4 shows Back to setup when opened from the checklist", async () => {
    openHealth("?from=setup");
    const back = await screen.findByRole(
      "link",
      { name: "Back to setup" },
      WAIT,
    );
    expect(back).toHaveAttribute("href", `/w/${WS}/setup`);
  });

  it("E4 explains the actions a role cannot take", async () => {
    chooseHealth({ role: "viewer", variant: "notAnalysed" });
    openHealth("", { role: "viewer" });
    const primary = await screen.findByRole(
      "button",
      { name: "Continue to analysis" },
      WAIT,
    );
    expect(primary).toHaveAttribute("aria-disabled", "true");
    expect(primary).toHaveAccessibleDescription(/^Needs the .+ role\.$/);
    const [box] = await screen.findAllByRole(
      "checkbox",
      { name: /^Include NR_0107_2/ },
      WAIT,
    );
    expect(box).toHaveAttribute("aria-disabled", "true");
    expect(box).toHaveAccessibleDescription(/^Needs the .+ role\.$/);
    const replace = screen.getAllByRole("button", {
      name: "Replace KPI_NR_17Nov.xlsx",
    })[0];
    expect(replace).toHaveAttribute("aria-disabled", "true");
  });

  it("E4 shows Access denied and Not found in place of the page", async () => {
    chooseHealth({ scenario: "no_permission" });
    const denied = openHealth();
    await screen.findByText(access.denied.title, {}, WAIT);
    denied.unmount();
    chooseHealth({ variant: "notFound" });
    openHealth("", { loadId: LOAD_ID });
    await screen.findByText(access.notFound.title, {}, WAIT);
  });

  it("E4 names what failed when the load cannot be read", async () => {
    chooseHealth({ scenario: "error" });
    openHealth();
    await screen.findByText("Couldn't load the data health", {}, WAIT);
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
  });
});
// E4's action tests: rejected rows and a blocked start, cells left out, the four primaries, the way back, role limits and failures.

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MockControls } from "@/lib/mock/controls";

import {
  resetWorklistTriage,
  testFiltersWords,
  testIssuePreviewWords,
  testWorklistAccess,
  testWorklistPageWords,
} from "../mocks/worklist-page-test-kit";
import {
  renderWorklist,
  type RenderOptions,
  setWorklistControls,
  WS,
} from "../mocks/worklist-test-kit";
import { WorklistScreen } from "./worklist-screen";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/issues",
  useParams: () => ({}),
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };

function open(
  options: RenderOptions = {},
  controls: Partial<MockControls> = {},
) {
  setWorklistControls({
    rolePreset: options.preset ?? "engineer",
    ...controls,
  });
  resetWorklistTriage();
  return renderWorklist(
    <WorklistScreen
      workspaceId={WS}
      words={testWorklistPageWords}
      filterWords={testFiltersWords}
      previewWords={testIssuePreviewWords}
      accessWords={testWorklistAccess}
    />,
    { preset: "engineer", ...options },
  );
}

const table = () =>
  within(screen.getByRole("table", { name: /Issues on 17 Nov 2026/ }));
const rowOf = (name: string) =>
  table().getByRole("link", { name }).closest("tr") as HTMLElement;
const select = (name: string) =>
  userEvent.click(table().getByRole("checkbox", { name: `Select ${name}` }));

beforeEach(() => {
  push.mockReset();
  Element.prototype.scrollIntoView = vi.fn();
});

describe("D2 worklist", () => {
  it("D2 lists the day's issues ranked by impact", async () => {
    open();
    await screen.findByRole("table", { name: /Issues on 17 Nov 2026/ }, WAIT);
    expect(table().getAllByRole("columnheader")).toHaveLength(10);
    const rows = table().getAllByRole("row").slice(1);
    expect(rows).toHaveLength(25);
    const names = [
      "Episode",
      "NR_0412_2",
      "NR_0388_1",
      "NR_0291_3",
      "NR_0107_2",
      "NR_0614_3",
      "NR_0533_1",
    ];
    names.forEach((name, index) => expect(rows[index]).toHaveTextContent(name));
    expect(rowOf("NR_0412_2")).toHaveTextContent("51.5% vs 74.5%");
    expect(rowOf("NR_0412_2")).toHaveTextContent("4,812 failed");
    expect(rowOf("NR_0412_2")).toHaveTextContent("Assigned · you");
    expect(
      screen.getByText(
        /312 issues · ranked by users or attempts affected · days in Asia\/Riyadh/,
      ),
    ).toBeVisible();
  });

  it("D2 folds a network-wide drop into one episode row", async () => {
    open();
    await screen.findByRole("table", {}, WAIT);
    const episode = table().getAllByRole("row")[1] as HTMLElement;
    expect(episode).toHaveTextContent("214 cells · 3 days");
    expect(episode).toHaveTextContent("18,400 failed");
    await userEvent.click(
      within(episode).getByRole("button", { name: "Show the 214 cells" }),
    );
    expect(push).toHaveBeenCalledWith(
      expect.stringContaining("/episodes/019a8c38-3c4d-7e5f-8a60-7b8c9d0e1f03"),
    );
  });

  it("D2 never shows a missing value as zero", async () => {
    open();
    await screen.findByRole("table", {}, WAIT);
    const missing = rowOf("NR_0533_1");
    expect(missing).toHaveTextContent("No value: /0 in the source");
    expect(missing).not.toHaveTextContent(/\b0 failed|\b0%/);
    expect(rowOf("NR_0107_2")).toHaveTextContent("Not enough data");
  });

  it("D2 adds and removes filters", async () => {
    const onUrlUpdate = vi.fn();
    open({ search: "?severity=critical,major", onUrlUpdate });
    const severity = await screen.findByRole("button", { name: "Severity" }, WAIT);
    expect(severity).toHaveTextContent("Critical, Major");
    await userEvent.click(screen.getByRole("button", { name: "Add filter" }));
    expect(await screen.findByRole("button", { name: "Close the filters" }, WAIT)).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(severity);
    await userEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Critical" }, WAIT));
    await userEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Major" }, WAIT));
    await waitFor(() => expect(onUrlUpdate.mock.calls.at(-1)?.[0].queryString).not.toContain("severity"));
  });

  it("D2 selects rows for bulk actions", async () => {
    open();
    await screen.findByRole("table", {}, WAIT);
    await select("NR_0412_2");
    const bar = await screen.findByRole("toolbar", { name: "Bulk actions" });
    expect(bar).toHaveTextContent("1 selected");
    await userEvent.click(
      table().getByRole("checkbox", { name: "Select all issues on this page" }),
    );
    await waitFor(() => expect(bar).toHaveTextContent("25 selected"));
  });

  it("D2 assigns and watches issues in bulk", async () => {
    open();
    await screen.findByRole("table", {}, WAIT);
    await select("NR_0291_3");
    await select("NR_0614_3");
    await userEvent.click(screen.getByRole("button", { name: "Watch" }));
    expect(
      await screen.findByText(/Watching 2 issues/, {}, WAIT),
    ).toBeVisible();
    await waitFor(() =>
      expect(rowOf("NR_0614_3")).toHaveTextContent("Watching"),
    );
    await select("NR_0107_2");
    await userEvent.click(screen.getByRole("button", { name: "Assign" }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Assign to me" }),
    );
    expect(
      await screen.findByText("Issue assigned to you", {}, WAIT),
    ).toBeVisible();
    await waitFor(() =>
      expect(rowOf("NR_0107_2")).toHaveTextContent("Assigned · you"),
    );
    expect(
      screen.getAllByRole("button", { name: "Undo" }).length,
    ).toBeGreaterThan(0);
  });

  it("D2 reports a partly failed bulk action", async () => {
    open({}, { variants: { worklist: "triagePartlyFails" } });
    await screen.findByRole("table", {}, WAIT);
    await select("NR_0291_3");
    await select("NR_0614_3");
    await userEvent.click(screen.getByRole("button", { name: "Watch" }));
    expect(
      await screen.findByText(
        "Watched 1 of 2. 1 issue couldn't be changed.",
        {},
        WAIT,
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("toolbar", { name: "Bulk actions" }),
    ).toHaveTextContent("1 selected");
  });

  it("D2 explains a triage action the role cannot take", async () => {
    open({ preset: "manager" });
    await screen.findByRole("table", {}, WAIT);
    await select("NR_0291_3");
    const assign = screen.getByRole("button", { name: "Assign" });
    expect(assign).toHaveAttribute("aria-disabled", "true");
    expect(assign).toHaveAccessibleDescription("Needs the Engineer role.");
  });

  it("D2 pages through the worklist", async () => {
    open();
    expect(await screen.findByText("Page 1 of 13", {}, WAIT)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Page 2 of 13", {}, WAIT)).toBeVisible();
    expect(screen.getByText(/26–50 of 312 issues/)).toBeVisible();
  });
});
// D2's screen tests: the ranked list, the folded episode, missing values, filters, selection, bulk triage, roles and paging.

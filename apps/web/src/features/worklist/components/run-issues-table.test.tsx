import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import { issuePagesFixtures } from "../mocks/issue-pages.fixtures";
import {
  NOTE,
  renderWorklist,
  type RenderOptions,
  RUN,
  setWorklistControls,
  testRunIssuesWords,
  WS,
} from "../mocks/worklist-test-kit";
import { issuesService } from "../services/issues-service.mock";
import { notesService } from "../services/notes-service.mock";
import { RunIssuesTable } from "./run-issues-table";

const WAIT = { timeout: 4000 };
const GROUP = issuePagesFixtures.run17NovGroup.group!;

const open = (options: RenderOptions & { report?: boolean } = {}) =>
  renderWorklist(
    <RunIssuesTable
      workspaceId={WS}
      runId={RUN}
      words={testRunIssuesWords}
      reportAction={options.report ? <span>The report</span> : null}
    />,
    options,
  );

const severity = async () =>
  screen.findByRole("combobox", { name: "Severity" }, WAIT);
const line = (words: string | RegExp) => screen.findByText(words, {}, WAIT);
const status = () => {
  const name = "Issues, ranked by impact";
  const [card] = screen.getAllByRole("region", { name });
  return within(card!).getByRole("status");
};
const cells = () =>
  within(screen.getByRole("table")).getAllByRole("link", { name: /^NR_/ });

describe("E6's issues", () => {
  beforeEach(() => setWorklistControls());

  it("E6 ranks issues by impact with counts and units", async () => {
    open();
    await line("Showing 8 of 31");
    const table = screen.getByRole("table");
    const ranks = within(table).getAllByLabelText(/^Rank \d+$/);
    expect(ranks.map((badge) => badge.textContent)).toEqual([..."12345678"]);
    expect(within(table).getByText("4,812 failed")).toBeInTheDocument();
    expect(within(table).queryByText(/score/i)).toBeNull();
  });

  it("E6 shows a missing impact as a dash with its reason", async () => {
    const [first] = issuePagesFixtures.run17Nov.data;
    const missing = {
      ...first!,
      impact_count: null,
      missing_reason: "The export has no counters",
    };
    const page = { ...issuePagesFixtures.run17Nov, data: [missing] };
    vi.spyOn(issuesService, "listIssues").mockResolvedValueOnce(page);
    open();
    await line("No value: The export has no counters");
    expect(screen.queryByText("0 failed")).toBeNull();
  });

  it("E6 filters issues by severity through the address, keeping the toolbar and the focus", async () => {
    const user = userEvent.setup();
    const onUrlUpdate = vi.fn();
    open({ onUrlUpdate });
    const toolbar = await screen.findByRole("heading", { level: 2 }, WAIT);
    const select = await severity();
    await user.click(select);
    await user.click(await screen.findByRole("option", { name: "Critical 4" }));
    await line("Showing 4 of 4");
    expect(toolbar).toBeInTheDocument();
    expect(select).toHaveFocus();
    const { searchParams } = onUrlUpdate.mock.lastCall?.[0] ?? {};
    expect(searchParams.get("severity")).toBe("critical");
    expect(select).toHaveTextContent("Critical 4");
    expect(status()).toHaveTextContent("Showing 4 critical issues");
  });

  it("E6 opens filtered from an address with a severity", async () => {
    open({ search: "?severity=major" });
    await line("Showing 8 of 11");
    expect(await severity()).toHaveTextContent("Major 11");
  });

  it("E6 filters to a group from the alert email, and the chip clears it", async () => {
    const user = userEvent.setup();
    const onUrlUpdate = vi.fn();
    open({ search: `?group=${GROUP.id}`, onUrlUpdate });
    await line(new RegExp(GROUP.name));
    await user.click(screen.getByRole("button", { name: /^Remove/ }));
    await line("Showing 8 of 31");
    const { searchParams } = onUrlUpdate.mock.lastCall?.[0] ?? {};
    expect(searchParams.get("group")).toBeNull();
  });

  it("ignores a group in the address that is not a UUID", async () => {
    const sent = vi.spyOn(issuesService, "listIssues");
    open({ search: "?group=..%2F..%2Fadmin" });
    await line("Showing 8 of 31");
    expect(sent.mock.lastCall?.[1].group ?? null).toBeNull();
    sent.mockRestore();
  });

  it("E6 shows all issues on request and collapses to the top 8", async () => {
    const user = userEvent.setup();
    open();
    await user.click(await screen.findByRole("button", { name: /all 31/ }));
    await line("Showing 31 of 31");
    expect(cells()).toHaveLength(31);
    expect(status()).toHaveTextContent("Showing 31 of 31 issues");
    await user.click(screen.getByRole("button", { name: /top 8/ }));
    await line("Showing 8 of 31");
  });

  it("says once why showing all failed, and announces nothing it did not load", async () => {
    const user = userEvent.setup();
    open();
    const button = await screen.findByRole("button", { name: /all 31/ });
    const failure = appError("unavailable", { cause: "timeout" });
    const list = vi.spyOn(issuesService, "listIssues");
    list.mockRejectedValueOnce(failure);
    await user.click(button);
    const told = "Couldn't load more issues. The request timed out.";
    await line(new RegExp(`^${told}`));
    const toasts = screen.getByRole("region", { name: "Messages" });
    expect(within(toasts).getAllByText(/timed out/)).toHaveLength(1);
    expect(status()).toBeEmptyDOMElement();
    expect(cells()).toHaveLength(8);
    list.mockRestore();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    await line("Showing 31 of 31");
  });

  it("shows a run with no issue without a link to itself", async () => {
    setWorklistControls({ scenario: "empty" });
    open();
    await line("No issues on 17 Nov");
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button", { name: /report/i })).toBeNull();
  });

  it("shows the report's own action on a run with no issue when the route gives it", async () => {
    setWorklistControls({ scenario: "empty" });
    open({ report: true });
    expect(await line("The report")).toBeInTheDocument();
  });

  it("E6 refreshes notes on a live decision", async () => {
    open();
    const row = (await screen.findAllByRole("row", {}, WAIT))[1]!;
    expect(row).toHaveTextContent("Waiting for you");
    const { data } = await notesService.getNote(WS, NOTE);
    act(() =>
      emitMockLiveEvent({
        type: "approval.decided",
        resource_type: "approval",
        resource_id: data.approval!.id,
        version: "approved",
      }),
    );
    await waitFor(() => expect(row).toHaveTextContent("Approved"), WAIT);
    expect(row).not.toHaveTextContent("Waiting for you");
  });
});
// Component tests of E6's issues over the mock: rank, impact, severity and group in the address, show all and its failure, live notes.

import { act, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import type { Issue, IssueRow, Note } from "../lib/worklist-types";
import { issuePagesFixtures } from "../mocks/issue-pages.fixtures";
import { issuesFixtures } from "../mocks/issues.fixtures";
import { notesFixtures } from "../mocks/notes.fixtures";
import {
  NOTE,
  renderWorklist,
  RUN,
  setWorklistControls,
  testIssueWords,
  testRunIssuesWords,
  testRunNotesWords,
  WS,
} from "../mocks/worklist-test-kit";
import { notesService } from "../services/notes-service.mock";
import { IssueBanners } from "./issue-banners";
import { IssueImpactCard } from "./issue-impact-card";
import { NoteCard } from "./note-card";
import { NoteCheck } from "./note-check";
import { RunIssuesGrid } from "./run-issues-grid";
import { RunNotesTable } from "./run-notes-table";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const ME = "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60";
const WAIT = { timeout: 4000 };

const showNote = (note: Note) =>
  renderWorklist(
    <NoteCard
      note={note}
      meId={ME}
      zone="Asia/Riyadh"
      words={testIssueWords}
      banner={null}
      editor={null}
      actions={null}
      decisionRef={null}
      onFigure={() => undefined}
    />,
  );

const showBanners = (issue: Issue) =>
  renderWorklist(
    <IssueBanners
      workspaceId={WS}
      issue={issue}
      zone="Asia/Riyadh"
      words={testIssueWords}
    />,
  );

beforeEach(() => setWorklistControls());

describe("D4's parts", () => {
  it.each([
    ["approved", "Approved by you at 08:41."],
    ["rejected", "Rejected by you at 08:41 · cause is wrong."],
    ["expired", "Nobody decided this note before its approval expired."],
  ] as const)("D4 shows each decided note: %s", async (state, line) => {
    showNote(notesFixtures[state]);
    expect(await screen.findByText(line)).toBeVisible();
    expect(screen.queryByText("Waiting for you")).toBeNull();
  });

  it("D4 lists number-check mismatches and hides the held figure", async () => {
    renderWorklist(
      <NoteCheck note={notesFixtures.figureHeld} words={testIssueWords} />,
    );
    const line =
      /4 of 5 figures match the source rows\. Held back: 90\.2%; the source rows say 92\.0%\./;
    expect(await screen.findByText(line)).toBeVisible();
    showNote({ ...notesFixtures.figureHeld, state: "waiting" });
    const figure = (name: string) =>
      screen.queryByRole("button", { name: `${name}, open its source` });
    expect(figure("90.2%")).toBeNull();
    expect(figure("51.5%")).toBeVisible();
  });

  it("D4 shows impact as counts and a dash when one is missing", async () => {
    const { nr04122 } = issuesFixtures;
    const users = {
      value: null,
      missing_reason: "No user counters in the file",
    };
    const issue = { ...nr04122, impact: { ...nr04122.impact, users } };
    renderWorklist(<IssueImpactCard issue={issue} words={testIssueWords} />);
    expect(await screen.findByText("4,812")).toBeVisible();
    expect(screen.getByText(/^of [\d,]+ attempts$/)).toBeVisible();
    expect(
      screen.getByText("No value: No user counters in the file"),
    ).toBeInTheDocument();
    expect(screen.queryByText("0")).toBeNull();
    expect(screen.queryByText(/score/i)).toBeNull();
  });

  it("D4 marks partial, stale and superseded issues", async () => {
    showBanners(issuesFixtures.partial);
    expect(await screen.findByText(/3 of 4 files/)).toBeVisible();
    showBanners(issuesFixtures.stale);
    expect(
      await screen.findByText(/The last file arrived 17 Nov · 06:12\./),
    ).toBeVisible();
    showBanners(issuesFixtures.superseded);
    const newer = await screen.findByRole("link", { name: /newer/i });
    expect(newer.getAttribute("href")).toContain(
      issuesFixtures.superseded.run.superseded_by,
    );
  });

  it("D4 withholds every write on a superseded issue", async () => {
    setWorklistControls({ variants: { worklist: "issueSuperseded" } });
    const { data } = await notesService.getNote(WS, NOTE);
    expect(data.allowed_actions).toEqual([]);
    expect(data.actions.every((action) => !action.allowed)).toBe(true);
    const reasons = data.withheld_actions.map((item) => item.reason);
    expect(new Set(reasons)).toEqual(
      new Set(["A newer analysis replaced this issue."]),
    );
  });
});

describe("E6's note states", () => {
  const withNote = (
    row: IssueRow,
    note: Partial<NonNullable<IssueRow["note"]>>,
  ): IssueRow => ({
    ...row,
    note: {
      ...row.note!,
      waiting_for_you: false,
      figure_held: false,
      ...note,
    },
  });

  it("E6 shows each note state in the issues", async () => {
    const rows = issuePagesFixtures.run17Nov.data.slice(0, 10);
    rows[8] = withNote(rows[8]!, { state: "rejected" });
    rows[9] = withNote(rows[9]!, { state: "expired" });
    renderWorklist(
      <RunIssuesGrid
        workspaceId={WS}
        rows={rows}
        words={testRunIssuesWords}
        labelledBy="t"
      />,
    );
    const table = await screen.findByRole("table", {}, WAIT);
    for (const word of [
      "Waiting for you",
      "Transport team",
      "Approved",
      "RAN optimisation",
      "Figure held back",
      "No note written",
      "Minor issues get no note",
      "Rejected",
      "Expired",
    ]) {
      expect(within(table).getAllByText(word).length).toBeGreaterThan(0);
    }
    expect(within(table).getByText("4,812 failed")).toBeVisible();
    expect(within(table).getAllByText("Episode R-12")[0]).toBeVisible();
  });

  const notes = () =>
    renderWorklist(
      <RunNotesTable workspaceId={WS} runId={RUN} words={testRunNotesWords} />,
    );

  it("E6 shows each note state in the notes table, with its action", async () => {
    notes();
    const table = await screen.findByRole("table", {}, WAIT);
    const [, first] = within(table).getAllByRole("row");
    expect(first).toHaveTextContent(
      /NR_0412_2.*5 of 5 match.*You.*2 h.*Review/,
    );
    expect(within(table).getAllByRole("link", { name: "Open" })).not.toEqual(
      [],
    );
    expect(within(table).getAllByText(/\d of \d match/)).toHaveLength(
      within(table).getAllByRole("row").length - 1,
    );
  });

  it("E6's notes table drops a note decided elsewhere, live", async () => {
    notes();
    const table = await screen.findByRole("table", {}, WAIT);
    const rows = () => within(table).getAllByRole("row");
    const before = rows().length;
    const { data } = await notesService.getNote(WS, NOTE);
    act(() =>
      emitMockLiveEvent({
        type: "approval.decided",
        resource_type: "approval",
        resource_id: data.approval!.id,
        version: "approved",
      }),
    );
    await waitFor(() => expect(rows()).toHaveLength(before - 1), WAIT);
    expect(within(table).queryByText("NR_0412_2")).toBeNull();
  });

  it("E6's notes table says when every note is reviewed", async () => {
    setWorklistControls({ variants: { worklist: "notesReviewed" } });
    notes();
    const { emptyReviewed, emptyTitle } = testRunNotesWords.own;
    expect(await screen.findByText(emptyTitle, {}, WAIT)).toBeVisible();
    expect(screen.getByText(emptyReviewed)).toBeVisible();
  });
});
// Component tests of D4's decided notes, number check, impact and banners, and E6's note states in both tables.

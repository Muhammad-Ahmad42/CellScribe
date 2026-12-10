import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderWorklist,
  RUN,
  setWorklistControls,
  testEpisodesWords,
  testRunIssuesWords,
  testRunNotesWords,
  testTopIssuesWords,
  WS,
} from "../mocks/worklist-test-kit";
import { EpisodesSection } from "./episodes-section-chunk";
import { RunIssuesTable } from "./run-issues-table-chunk";
import { RunNotesTable } from "./run-notes-table-chunk";
import { TopIssuesCard } from "./top-issues-card-chunk";

const code = vi.hoisted(() => ({ fails: false }));

function arrive<T>(part: T): T {
  if (code.fails) throw new Error("the chunk did not load");
  return part;
}

vi.mock("./run-issues-table", () => ({
  get RunIssuesTable() {
    return arrive(() => <p>the issues</p>);
  },
}));
vi.mock("./run-notes-table", () => ({
  get RunNotesTable() {
    return arrive(() => <p>the notes</p>);
  },
}));
vi.mock("./episodes-section", () => ({
  get EpisodesSection() {
    return arrive(() => <p>the episodes</p>);
  },
}));
vi.mock("./top-issues-card", () => ({
  get TopIssuesCard() {
    return arrive(() => <p>the top issues</p>);
  },
}));

const WAIT = { timeout: 4000 };
const run = { workspaceId: WS, runId: RUN };

const parts = [
  ["E6's issues", "Couldn't load the issues", "the issues"],
  ["E6's notes", "Couldn't load the notes", "the notes"],
  ["E6's episodes", "Couldn't load the episodes", "the episodes"],
  ["D1's top issues", "Couldn't load issues", "the top issues"],
] as const;

const page = (
  <>
    <RunIssuesTable {...run} words={testRunIssuesWords} />
    <RunNotesTable {...run} words={testRunNotesWords} />
    <EpisodesSection {...run} words={testEpisodesWords} />
    <TopIssuesCard workspaceId={WS} words={testTopIssuesWords} />
    <p>the rest of the page</p>
  </>
);

describe("a worklist part whose code does not arrive fails alone", () => {
  beforeEach(() => {
    code.fails = true;
    setWorklistControls();
  });

  it("E6 and D1 parts say they can't load beside the rest of the page, and Retry brings each", async () => {
    renderWorklist(page);
    for (const [, title] of parts) {
      expect(await screen.findByText(title, {}, WAIT)).toBeInTheDocument();
    }
    expect(screen.getByText("the rest of the page")).toBeInTheDocument();
    code.fails = false;
    const user = userEvent.setup();
    for (const [, , loaded] of parts) {
      const [retry] = screen.getAllByRole("button", { name: "Retry" });
      await user.click(retry!);
      expect(await screen.findByText(loaded, {}, WAIT)).toBeInTheDocument();
    }
  });
});
// The worklist parts as chunks (P147): each fails for itself with its own title and Retry, beside the rest of the page.

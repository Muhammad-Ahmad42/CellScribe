import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderWorklist,
  type RenderOptions,
  RUN,
  setWorklistControls,
  testEpisodesWords,
  testRunIssuesWords,
  testRunNotesWords,
  testTopIssuesWords,
  WS,
} from "../mocks/worklist-test-kit";
import { episodesService } from "../services/episodes-service.mock";
import { issuesService } from "../services/issues-service.mock";
import { notesService } from "../services/notes-service.mock";
import { EpisodesSection } from "./episodes-section";
import { RunIssuesTable } from "./run-issues-table";
import { RunNotesTable } from "./run-notes-table";
import { TopIssuesCard } from "./top-issues-card";

const WAIT = { timeout: 4000 };
const run = { workspaceId: WS, runId: RUN };

const lists = (
  <>
    <TopIssuesCard workspaceId={WS} words={testTopIssuesWords} />
    <EpisodesSection {...run} words={testEpisodesWords} />
    <RunIssuesTable {...run} words={testRunIssuesWords} />
    <RunNotesTable {...run} words={testRunNotesWords} />
  </>
);

const spies = () => [
  vi.spyOn(issuesService, "listIssues"),
  vi.spyOn(episodesService, "listEpisodes"),
  vi.spyOn(notesService, "listNotes"),
];

const episodes = (options: RenderOptions = {}) =>
  renderWorklist(
    <EpisodesSection {...run} words={testEpisodesWords} />,
    options,
  );

const whens = async () => {
  const cards = await screen.findAllByRole("article", {}, WAIT);
  return cards.map((card) => {
    const term = within(card).getByText("When");
    return term.nextElementSibling?.textContent;
  });
};

beforeEach(() => setWorklistControls());
afterEach(() => vi.restoreAllMocks());

describe("D1's and E6's lists read only what the role may see", () => {
  it("asks for nothing, and shows nothing, without issues.read and notes.read", async () => {
    const reads = spies();
    setWorklistControls({ rolePreset: "care_agent" });
    const { service } = renderWorklist(lists, { preset: "care_agent" });
    await vi.waitFor(() => expect(service.getMe).toHaveBeenCalled());
    await new Promise((done) => setTimeout(done, 50));
    for (const read of reads) expect(read).not.toHaveBeenCalled();
    expect(screen.queryByRole("region", { name: /issues/i })).toBeNull();
    expect(screen.queryByText("Episodes")).toBeNull();
  });

  it("reads each list for a role that may see them", async () => {
    const reads = spies();
    renderWorklist(lists);
    await screen.findByText("Showing 8 of 31", {}, WAIT);
    for (const read of reads) expect(read).toHaveBeenCalled();
  });
});

describe("E6's episodes", () => {
  it("show hours at V1, in the workspace's zone", async () => {
    episodes();
    expect(await whens()).toEqual([
      "16 Nov 01:00 · still open",
      "17 Nov 18:00 to 23:00",
    ]);
    expect(screen.getAllByRole("link", { name: "Open episode" })).toHaveLength(
      2,
    );
  });

  it("E6 hides the V1 episode link at the MVP release, and episodes show days", async () => {
    setWorklistControls({ release: "mvp" });
    episodes({ release: "mvp" });
    expect(await whens()).toEqual(["16 Nov · still open", "17 Nov"]);
    expect(screen.queryByRole("link", { name: "Open episode" })).toBeNull();
  });
});
// Component tests of D1's and E6's lists: no read without its capability, and the episodes' hours at V1 and days in the MVP.

import { act, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { useRead } from "@/lib/reads";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";
import { createResourceStore } from "@/lib/store";

import {
  holdReferenceMorning,
  renderInPage,
  RUN,
  settled,
  testAnalysesWords,
  WS,
} from "../mocks/analyses-test-kit";
import { NOTE_APPROVAL_ID, resetRunDecisions } from "../mocks/run-decisions";
import { runsService } from "../services";
import { RunPage } from "./run-page";
import { RunResultsHeader } from "./run-results-header";
import { RunStatCards } from "./run-stat-cards";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const words = testAnalysesWords();
const access = testAccessWords();
const run = { workspaceId: WS, runId: RUN };

function page(part?: ReactNode) {
  return renderInPage(
    <RunPage
      {...run}
      page="Analysis results"
      words={words}
      access={access}
      header={<RunResultsHeader {...run} listLabel="Analyses" words={words} />}
    >
      <RunStatCards {...run} words={words} />
      {part}
    </RunPage>,
  );
}

function StagePart({ read }: { read: () => Promise<string> }) {
  const { resource } = useRead({
    key: "test.part",
    events: ["reset"],
    create: () =>
      createResourceStore<string>(async () => ({ data: await read() })),
  });
  return <p>{[resource.status, resource.data].filter(Boolean).join(" ")}</p>;
}

const summary = () => screen.getByRole("list", { name: "Summary" });

function decide(decision: "approved" | "rejected:other") {
  emitMockLiveEvent({
    type: "approval.decided",
    resource_type: "approval",
    resource_id: NOTE_APPROVAL_ID,
    version: decision,
  });
}

describe("E6's run parts", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    resetRunDecisions();
    vi.useRealTimers();
  });

  it("E6 shows the run and its summary", async () => {
    page();
    await screen.findByRole("heading", {
      level: 1,
      name: "Analysis results · 17 Nov",
    });
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(crumbs).toHaveTextContent("Analyses/Daily load · 17 Nov");
    expect(
      within(crumbs).getByRole("link", { name: "Analyses" }),
    ).toHaveAttribute("href", `/w/${WS}/analyses`);
    expect(
      screen.getByText(
        /Finished 06:38 · 4 files · 956 cells · data health 92 of 100/,
      ),
    ).toHaveTextContent(/times in Asia\/Riyadh$/);
    for (const line of [
      "31",
      "4 critical · 11 major · 16 minor",
      "32 cells folded into 2 rows",
      "1 for you · 5 for others · 9 approved",
      "147 of 148",
      "1 figure held back",
    ]) {
      expect(summary()).toHaveTextContent(line);
    }
    expect(document.title).toBe("Analysis results · 17 Nov · CellScribe");
  });

  it("E6's header loads as blocks alone, with no half-written crumbs", async () => {
    vi.spyOn(runsService, "getRun").mockReturnValue(
      new Promise(() => undefined),
    );
    page();
    const part = await settled();
    expect(within(part).queryByRole("navigation")).toBeNull();
    expect(part).not.toHaveTextContent("Analyses");
    expect(part.querySelector("[data-crumbs]")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    vi.restoreAllMocks();
  });

  it.each([
    ["running", "This analysis is still running.", "See its progress"],
    ["failed", "This analysis failed.", "See what failed"],
  ])(
    "E6 shows running, failed and superseded analyses: %s shows its banner alone",
    async (variant, lead, link) => {
      setMockControls({ variants: { analyses: variant } });
      page();
      await screen.findByText(lead);
      expect(screen.getByRole("link", { name: link })).toHaveAttribute(
        "href",
        `/w/${WS}/analyses/${RUN}/progress`,
      );
      expect(screen.queryByRole("list", { name: "Summary" })).toBeNull();
    },
  );

  it("E6 shows running, failed and superseded analyses: superseded keeps its results", async () => {
    setMockControls({ variants: { analyses: "superseded" } });
    page();
    await screen.findByText("A newer analysis replaced this one.");
    expect(
      screen.getByRole("link", { name: "Open the newer analysis" }),
    ).toHaveAttribute(
      "href",
      `/w/${WS}/analyses/019a8c50-2d3e-7f40-8a51-b6c7d8e9f001`,
    );
    expect(summary()).toHaveTextContent("147 of 148");
  });

  it("E6 marks partial and stale data: the strip and the banner", async () => {
    setMockControls({ scenario: "partial" });
    const { unmount } = page();
    await screen.findByText(/3 of 4 files loaded for 17 Nov/);
    unmount();
    setMockControls({ scenario: "stale" });
    page();
    await screen.findByText(/The last file arrived 17 Nov 2026 · 06:12/);
  });

  it("shows the empty stat lines of a run that found nothing", async () => {
    setMockControls({ scenario: "empty" });
    page();
    await screen.findByText("None found");
    for (const line of [
      "None today",
      "Nothing waiting",
      "No figures to check",
    ]) {
      expect(within(summary()).getByText(line)).toBeInTheDocument();
    }
  });

  it.each([
    [
      "approved",
      "1 for you · 5 for others · 9 approved",
      "5 for others · 10 approved",
    ],
    [
      "rejected:other",
      "1 for you · 5 for others · 9 approved",
      "5 for others · 9 approved",
    ],
  ] as const)(
    "E6 refreshes notes on a live decision: the notes stat, %s",
    async (decision, before, after) => {
      page();
      await screen.findByText(before);
      decide(decision);
      await waitFor(() =>
        expect(within(summary()).getByText(after)).toBeInTheDocument(),
      );
    },
  );

  it("E6 loads its parts anew when the run ends, never showing what they read before", async () => {
    setMockControls({ variants: { analyses: "noReport" } });
    const read = vi.fn(async () => "none yet");
    page(<StagePart read={read} />);
    await screen.findByText("ready none yet");
    act(() => setMockControls({ variants: { analyses: "running" } }));
    await screen.findByText("This analysis is still running.");
    expect(screen.queryByText("ready none yet")).toBeNull();
    let answer: (text: string) => void = () => undefined;
    read.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    act(() => setMockControls({ variants: {} }));
    await screen.findByText("loading");
    expect(screen.queryByText("ready none yet")).toBeNull();
    answer("31 issues");
    await screen.findByText("ready 31 issues");
  });

  it("shows A9 for a run that is not found", async () => {
    setMockControls({ variants: { analyses: "notFound" } });
    page();
    await screen.findByRole("heading", { name: "Page not found" });
    expect(screen.queryByRole("list", { name: "Summary" })).toBeNull();
  });

  it("shows A8 for a run the person may not read", async () => {
    setMockControls({ overrides: { analyses: "no_permission" } });
    page();
    await screen.findByRole("heading", { name: "You can't open this page" });
  });

  it("shows the page error when the run read fails, with its reference, under a heading that names the page", async () => {
    setMockControls({ overrides: { analyses: "error" } });
    page();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load this analysis");
    expect(alert).toHaveTextContent(/Reference \w+/);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /^Analysis results$/,
    );
    expect(await settled()).not.toHaveTextContent("Issues found");
  });
});
// Tests E6's run parts: the header and summary, each run state, partial and stale, empty, a live decision, and A9, A8 or the error.

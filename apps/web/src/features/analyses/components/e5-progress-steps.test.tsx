import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { emitMockEvent, emitMockLiveEvent } from "@/lib/realtime/mocks";
import { PAUSE_AFTER_MS } from "@/lib/realtime/timers";

import { stepsUpTo, runningStep } from "../mocks/run-steps.fixtures";
import { runsFixtures } from "../mocks/runs.fixtures";
import {
  holdReferenceMorning,
  renderWithUrl,
  RUN,
  testProgressWords,
  WS,
} from "../mocks/runs-test-kit";
import type { Run } from "../schemas/run-schema";
import { runsService } from "../services";
import { ProgressPage } from "./progress-page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const words = testProgressWords();
const access = testAccessWords();
const WAIT = { timeout: 4000 };

function open() {
  return renderWithUrl(
    <ProgressPage
      workspaceId={WS}
      runId={RUN}
      page="Analysis progress"
      listLabel="Analyses"
      words={words}
      access={access}
    />,
  );
}

const steps = async () =>
  within(await screen.findByRole("list", { name: "Steps" }, WAIT));
const live = () =>
  screen
    .getAllByRole("status")
    .find((each) => each.className.includes("sr-only"))!;

function moved(): Run {
  const next = stepsUpTo("rank_impact", runningStep, "waiting");
  return { ...runsFixtures.running, steps: next };
}

describe("E5 · Analysis progress steps", () => {
  beforeEach(() => {
    setMockControls({ ...DEFAULT_CONTROLS, variants: { analyses: "running" } });
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("E5 shows the eight steps in order", async () => {
    open();
    const list = await steps();
    const items = list.getAllByRole("listitem");
    expect(
      items.map((item) => item.querySelector("[id^=run-step-]")?.textContent),
    ).toEqual([
      "Read the files",
      "Check data health",
      "Compare with baselines",
      "Match fault signatures",
      "Rank by impact",
      "Find likely causes",
      "Write notes",
      "Check every number",
    ]);
    expect(items[2]).toHaveTextContent("Done · 06:15 · 2 min 20 s");
    expect(items[3]).toHaveTextContent("Running · since 06:15");
    expect(items[3]).toHaveAttribute("aria-current", "step");
    expect(items[7]).toHaveTextContent("Waiting");
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Analysis progress · 17 Nov",
      }),
    ).toBeVisible();
    expect(
      screen.getByText("Scheduled · started 06:12 · 4 files · 956 cells"),
    ).toBeVisible();
  });

  it("E5 shows the steps the load already did", async () => {
    open();
    const list = await steps();
    const [read, health] = list.getAllByRole("listitem");
    for (const item of [read!, health!]) {
      expect(item).toHaveTextContent("Loaded 18 Nov · 06:12");
    }
    expect(health).toHaveTextContent("Data health 92 of 100");
    expect(
      within(health!).getByRole("link", { name: "Open data health" }),
    ).toBeVisible();
  });

  it("E5 moves a step only when an event arrives", async () => {
    const get = vi
      .spyOn(runsService, "getRun")
      .mockResolvedValueOnce(structuredClone(runsFixtures.running))
      .mockResolvedValue(moved());
    open();
    const list = await steps();
    await act(() => new Promise((done) => setTimeout(done, 600)));
    expect(list.getAllByRole("listitem")[3]).toHaveTextContent("Running");
    expect(get).toHaveBeenCalledTimes(1);
    act(() =>
      emitMockLiveEvent({
        type: "job.progress",
        resource_type: "run",
        resource_id: RUN,
        version: "5",
      }),
    );
    await waitFor(
      () =>
        expect(list.getAllByRole("listitem")[3]).toHaveTextContent(
          /^Match fault signaturesDone/,
        ),
      WAIT,
    );
    expect(list.getAllByRole("listitem")[4]).toHaveAttribute(
      "aria-current",
      "step",
    );
  });

  it("E5 announces step changes politely", async () => {
    vi.spyOn(runsService, "getRun")
      .mockResolvedValueOnce(structuredClone(runsFixtures.running))
      .mockResolvedValue(moved());
    open();
    await steps();
    expect(live()).toHaveTextContent("");
    act(() =>
      emitMockLiveEvent({
        type: "job.progress",
        resource_type: "run",
        resource_id: RUN,
        version: "5",
      }),
    );
    await waitFor(
      () =>
        expect(live()).toHaveTextContent(
          "Match fault signatures done. Rank by impact running.",
        ),
      WAIT,
    );
    expect(live()).toHaveAttribute("role", "status");
  });

  it("E5 shows not enough data and warnings on their steps", async () => {
    const run = structuredClone(runsFixtures.running);
    const warnings = [
      { code: "baseline_days", count: 12, text: "" },
      { code: "template_notes", count: 3, text: "" },
      { code: "figures_held_back", count: 1, text: "" },
    ] as const;
    run.steps[2]!.warnings = [...warnings];
    vi.spyOn(runsService, "getRun").mockResolvedValue(run);
    open();
    const item = (await steps()).getAllByRole("listitem")[2]!;
    expect(within(item).getByText("Not enough data")).toBeVisible();
    for (const line of [
      "12 cells have too few days for a baseline, so CellScribe does not guess their causes.",
      "3 notes use the fixed template: the model didn't answer.",
      "1 figure held back",
    ]) {
      expect(item).toHaveTextContent(line);
    }
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("E5 says when live updates pause", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-11-18T05:40:00Z"));
    const get = vi.spyOn(runsService, "getRun");
    open();
    await steps();
    act(() => emitMockEvent("streamDropped"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PAUSE_AFTER_MS);
    });
    expect(
      screen.getByText(/^Live updates paused at \d\d:\d\d\./),
    ).toBeVisible();
    const before = get.mock.calls.length;
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(screen.getByRole("button", { name: "Refresh" }));
    await waitFor(() => expect(get.mock.calls.length).toBeGreaterThan(before));
    act(() => emitMockEvent("streamRestored"));
    await waitFor(() =>
      expect(screen.queryByText(/^Live updates paused/)).toBeNull(),
    );
  });
});
// Unit tests of E5's timeline: the eight steps, the load's two, moving only on events, polite announcements, warnings and paused updates.

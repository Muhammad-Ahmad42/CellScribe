import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { problemFixtures } from "@/lib/mock";

import { dayOptions } from "../lib/start-options";
import { loadDaysFixtures } from "../mocks/start-reads.fixtures";
import {
  access,
  pass,
  renderAnalysisPage,
  setControls,
  startPageWords,
  WS,
} from "../mocks/start-upload-test-kit";
import { checkStart, type StartValues } from "../schemas/start-analysis-schema";
import { runsService } from "../services";
import { StartAnalysisPage } from "./start-analysis-page";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/w/ws/analyses/new",
  useRouter: () => ({ ...router, replace: vi.fn(), prefetch: vi.fn() }),
}));

function renderStart(search = "", onUrlUpdate = vi.fn()) {
  const view = renderAnalysisPage(
    <StartAnalysisPage
      workspaceId={WS}
      words={startPageWords}
      access={access}
    />,
    { search, onUrlUpdate },
  );
  return { ...view, onUrlUpdate };
}

const run = () => screen.findByRole("button", { name: "Run the analysis" });
const radio = (name: string) => screen.getByRole("radio", { name });

describe("E2 Start analysis", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    router.push.mockReset();
    setControls();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("E2 switches its main button with the data choice", async () => {
    renderStart();
    await run();
    radio("New files").click();
    expect(
      await screen.findByRole("button", { name: "Continue to upload" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The days come from the files you upload."),
    ).toBeInTheDocument();
  });

  it("E2 lists loaded days with their data health", async () => {
    renderStart();
    await run();
    const first = screen.getByRole("combobox", { name: "First day" });
    expect(first).toHaveTextContent(
      "17 Nov 2026 · 4 files · data health 92 of 100",
    );
    const labels = dayOptions(loadDaysFixtures.recent.data, startPageWords).map(
      ({ label }) => label,
    );
    expect(labels.slice(0, 2)).toEqual([
      "17 Nov 2026 · 4 files · data health 92 of 100",
      "16 Nov 2026 · 4 files · data health 95 of 100",
    ]);
  });

  it("E2 shows each field message under its field", async () => {
    renderStart();
    await run();
    radio("A group").click();
    (await run()).click();
    expect(await screen.findByText("Choose a group")).toBeInTheDocument();
    radio("Chosen cells").click();
    radio("Chosen KPIs").click();
    (await run()).click();
    expect(
      await screen.findByText("Enter at least one cell name"),
    ).toBeInTheDocument();
    expect(screen.getByText("Choose at least one KPI")).toBeInTheDocument();
    const days: StartValues = {
      data: "loaded",
      firstDay: "2026-11-17",
      lastDay: "2026-11-10",
      cells: "all",
      groupId: "",
      cellNames: "",
      kpis: "all",
      kpiSlots: [],
    };
    expect(checkStart(days)).toEqual({ lastDay: "lastBeforeFirst" });
    expect(checkStart({ ...days, firstDay: "", lastDay: "" })).toEqual({
      firstDay: "firstDay",
    });
  });

  it("E2 names the cells the workspace doesn't have", async () => {
    const { user } = renderStart();
    await run();
    radio("Chosen cells").click();
    const names = await screen.findByRole("textbox", { name: "Cell names" });
    await user.type(names, "NR_0412_2, NR_9999_1");
    (await run()).click();
    expect(
      await screen.findByText(
        "These cells aren't in this workspace: NR_9999_1",
      ),
    ).toBeInTheDocument();
    expect(names).toHaveValue("NR_0412_2, NR_9999_1");
    expect(names).toHaveAttribute("aria-invalid", "true");
  });

  it("E2 takes days and cells left out from the address", async () => {
    const { onUrlUpdate } = renderStart(
      "?first_day=2026-11-10&last_day=2026-11-12&exclude=4107,4233",
    );
    await run();
    expect(
      screen.getByRole("combobox", { name: "First day" }),
    ).toHaveTextContent("10 Nov 2026");
    expect(
      screen.getByRole("combobox", { name: "Last day" }),
    ).toHaveTextContent("12 Nov 2026");
    expect(
      screen.getByText("2 cells left out after the data health check"),
    ).toBeInTheDocument();
    screen.getByRole("button", { name: "Include them again" }).click();
    expect(
      await screen.findByText("The cells are back in the analysis"),
    ).toBeInTheDocument();
    await pass(100);
    expect(onUrlUpdate).toHaveBeenCalled();
    expect(onUrlUpdate.mock.calls.at(-1)?.[0].queryString).not.toContain(
      "exclude",
    );
  });

  it("E2 explains a group option with no groups", async () => {
    setControls("noGroups");
    renderStart();
    await run();
    const group = radio("A group");
    expect(group).toHaveAttribute("aria-disabled", "true");
    expect(group).toHaveAccessibleDescription(startPageWords.cells.noGroups);
  });

  it("E2 says when a day is already analysed", async () => {
    renderStart();
    await run();
    expect(
      screen.getByText("17 Nov 2026 is already analysed."),
    ).toBeInTheDocument();
    radio("Chosen KPIs").click();
    await pass(50);
    expect(
      screen.queryByText("17 Nov 2026 is already analysed."),
    ).not.toBeInTheDocument();
  });

  it("E2 retries a start with the same idempotency key", async () => {
    const start = runsService.startRuns;
    const spy = vi.spyOn(runsService, "startRuns");
    spy.mockRejectedValueOnce(structuredClone(problemFixtures.unavailable));
    spy.mockImplementation(start);
    renderStart();
    (await run()).click();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't start the analysis. Your choices are kept. Try again.",
    );
    (await run()).click();
    await pass(100);
    const keys = spy.mock.calls.map(([, , options]) => options.idempotencyKey);
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
    expect(router.push).toHaveBeenCalledWith(
      expect.stringMatching(
        new RegExp(`^/w/${WS}/analyses/[0-9a-f-]+/progress$`),
      ),
    );
  });

  it("E2 opens E1 on manual runs with a toast when one run starts per day", async () => {
    renderStart("?first_day=2026-11-15&last_day=2026-11-17");
    (await run()).click();
    expect(
      await screen.findByText("3 analyses started · one per day"),
    ).toBeInTheDocument();
    expect(router.push).toHaveBeenCalledWith(
      `/w/${WS}/analyses?trigger=manual`,
    );
  });
});
// E2's unit tests: the main button, the days, each field's message, a 422, the address, no groups, the banner, the key on a retry.

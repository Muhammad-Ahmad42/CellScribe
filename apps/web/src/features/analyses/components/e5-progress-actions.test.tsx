import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { resetStartedRuns } from "../mocks/started-runs";
import { runsFixtures } from "../mocks/runs.fixtures";
import {
  holdReferenceMorning,
  renderWithUrl,
  retryableFailure,
  RUN,
  testProgressWords,
  WS,
} from "../mocks/runs-test-kit";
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

const button = (name: string) => screen.findByRole("button", { name }, WAIT);

describe("E5 · Analysis progress actions and states", () => {
  beforeEach(() => {
    setMockControls({ ...DEFAULT_CONTROLS, variants: { analyses: "running" } });
    holdReferenceMorning();
  });
  afterEach(() => {
    resetStartedRuns();
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("E5 cancels a running analysis after confirming", async () => {
    const cancel = vi.spyOn(runsService, "cancelRun");
    const user = userEvent.setup();
    open();
    await user.click(await button("Cancel analysis"));
    const dialog = await screen.findByRole("alertdialog", {}, WAIT);
    expect(dialog).toHaveTextContent("Cancel this analysis?");
    expect(dialog).toHaveTextContent("Results so far are discarded");
    await user.click(
      within(dialog).getByRole("button", { name: "Cancel analysis" }),
    );
    await screen.findByText("Stopping after the current step.", {}, WAIT);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledWith(
      WS,
      RUN,
      expect.objectContaining({ idempotencyKey: expect.any(String) }),
    );
    expect(
      screen.getByRole("button", { name: "Cancel analysis" }),
    ).toHaveAttribute("aria-disabled", "true");
    expect(
      screen.getByRole("button", { name: "Cancel analysis" }),
    ).toHaveAccessibleDescription("Already stopping");
    await waitFor(
      () => expect(document.getElementById("run-stopping")).toHaveFocus(),
      WAIT,
    );
  });

  it("E5 keeps running and returns focus when the dialog is closed", async () => {
    const cancel = vi.spyOn(runsService, "cancelRun");
    const user = userEvent.setup();
    open();
    await user.click(await button("Cancel analysis"));
    await user.click(await button("Keep running"));
    await waitFor(
      () => expect(screen.queryByRole("alertdialog")).toBeNull(),
      WAIT,
    );
    await waitFor(
      () =>
        expect(
          screen.getByRole("button", { name: "Cancel analysis" }),
        ).toHaveFocus(),
      WAIT,
    );
    expect(cancel).not.toHaveBeenCalled();
  });

  it("E5 retries a failed step", async () => {
    const failed = retryableFailure();
    const retried = {
      ...failed,
      state: "running" as const,
      steps: runsFixtures.running.steps,
      failure: null,
      allowed_actions: ["cancel" as const],
    };
    vi.spyOn(runsService, "getRun").mockResolvedValue(failed);
    const retry = vi
      .spyOn(runsService, "retryRun")
      .mockResolvedValue({ run: retried, job: { id: "9" } });
    const user = userEvent.setup();
    open();
    const alert = await screen.findByRole("alert", {}, WAIT);
    expect(alert).toHaveTextContent("Match fault signatures failed.");
    expect(alert).toHaveTextContent("Retry the step, or start a new analysis.");
    expect(
      screen.getByText(
        "This step stopped after 3 attempts. Reference 4bf92f3577b34da6a3ce929d0e0e4736.",
      ),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(retry).toHaveBeenCalledWith(
      WS,
      RUN,
      expect.objectContaining({ idempotencyKey: expect.any(String) }),
    );
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull(), WAIT);
    await waitFor(
      () =>
        expect(
          document.getElementById("run-step-match_signatures"),
        ).toHaveFocus(),
      WAIT,
    );
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
  });

  it("E5 points a failed read to the file and its mapping", async () => {
    setMockControls({
      rolePreset: "engineer",
      variants: { analyses: "failed" },
    });
    open();
    const alert = await screen.findByRole("alert", {}, WAIT);
    expect(alert).toHaveTextContent("Read the files failed.");
    expect(alert).toHaveTextContent(
      "Fix or replace the file, then start a new analysis.",
    );
    expect(
      screen.getByText("KPI_NR_17Nov.xlsx couldn't be read."),
    ).toBeVisible();
    const steps = within(screen.getByRole("list", { name: "Steps" }));
    expect(steps.getByRole("link", { name: "Open data health" })).toBeVisible();
    expect(
      steps.getByRole("link", { name: "Open file formats and mapping" }),
    ).toHaveAttribute("href", `/w/${WS}/settings/file-formats`);
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
    expect(
      screen.getByRole("link", { name: "Start a new analysis" }),
    ).toHaveAttribute("href", `/w/${WS}/analyses/new?run=${RUN}`);
  });

  it("E5 shows the file links and Start a new analysis disabled with their reasons", async () => {
    setMockControls({
      rolePreset: "care_agent",
      variants: { analyses: "failed" },
    });
    open();
    await screen.findByRole("alert", {}, WAIT);
    const steps = within(screen.getByRole("list", { name: "Steps" }));
    const health = steps.getByRole("button", { name: "Open data health" });
    expect(health).toHaveAttribute("aria-disabled", "true");
    expect(health).toHaveAccessibleDescription(
      "You need access to data loads to open data health.",
    );
    const mapping = steps.getByRole("button", {
      name: "Open file formats and mapping",
    });
    expect(mapping).toHaveAttribute("aria-disabled", "true");
    expect(mapping).toHaveAccessibleDescription(
      "You need access to file formats to open them.",
    );
    const start = screen.getByRole("button", { name: "Start a new analysis" });
    expect(start).toHaveAttribute("aria-disabled", "true");
    expect(start).toHaveAccessibleDescription(
      "You need access to run analyses to start one.",
    );
  });

  it("E5 explains Cancel and Retry for a role that cannot run", async () => {
    const reason = "Engineers and workspace admins can run analyses";
    const withheld = [
      {
        action: "cancel",
        code: "missing_capability" as const,
        reason,
        required_roles: ["engineer"],
      },
      {
        action: "retry",
        code: "missing_capability" as const,
        reason,
        required_roles: ["engineer"],
      },
    ];
    vi.spyOn(runsService, "getRun").mockResolvedValueOnce({
      ...runsFixtures.running,
      allowed_actions: [],
      withheld_actions: withheld,
    });
    open();
    const cancel = await button("Cancel analysis");
    expect(cancel).toHaveAttribute("aria-disabled", "true");
    expect(cancel).toHaveAccessibleDescription(reason);
  });

  it("E5 hides Retry on a failed step the role may not retry", async () => {
    const failed = { ...retryableFailure(), allowed_actions: [] };
    vi.spyOn(runsService, "getRun").mockResolvedValue(failed);
    open();
    await screen.findByRole("alert", {}, WAIT);
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
  });
});
// Unit tests of E5's actions: cancel with O13, keep running, retry, a failed read and the actions a role may not take.

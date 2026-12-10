import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";

import {
  renderJ8,
  setJ8Controls,
  targetOf,
  withJ8Controls,
} from "../mocks/file-formats-test-kit";
import { columnMapService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const choose = async (name: string, option: string) => {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("combobox", { name }));
  await user.click(await screen.findByRole("option", { name: option }));
};

const button = async (name: string) => {
  await waitFor(() =>
    expect(screen.getByRole("button", { name })).not.toHaveAttribute(
      "aria-disabled",
    ),
  );
  return screen.getByRole("button", { name });
};

describe("J8 · File formats and mapping, actions", () => {
  withJ8Controls();

  it("J8 tests a draft mapping on the last file", async () => {
    const test = vi.spyOn(columnMapService, "test");
    const save = vi.spyOn(columnMapService, "save");
    renderJ8();
    await userEvent.setup().click(await button("Test on the last file"));
    expect(
      await screen.findByText(
        /12,082 rows read · 956 cells · 17 Nov · no rows rejected/,
        {},
        { timeout: 3000 },
      ),
    ).toBeInTheDocument();
    expect(test.mock.calls[0]?.[1].columns).toHaveLength(16);
    expect(test.mock.calls[0]?.[2].idempotencyKey).toMatch(/.+/);
    expect(save).not.toHaveBeenCalled();
  });

  it("J8 shows the rows a test rejects", async () => {
    setJ8Controls("fileFormatsTestProblems");
    renderJ8();
    await userEvent.setup().click(await button("Test on the last file"));
    expect(
      await screen.findByText(
        /214 of 12,082 rows would be rejected\./,
        {},
        { timeout: 3000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Showing 25 of 214")).toBeInTheDocument();
  });

  it("J8 saves the mapping and the formulas", async () => {
    const saveMap = vi.spyOn(columnMapService, "save");
    const saveKpi = vi.spyOn(columnMapService, "saveKpi");
    renderJ8();
    expect(
      await screen.findByRole("button", { name: "Save changes" }),
    ).toHaveAttribute("aria-disabled", "true");
    await choose(
      "Maps to, for column Call Drop Rate (%)",
      "Ignore this column",
    );
    await choose("Better when, for DL throughput", "Lower");
    await userEvent.setup().click(await button("Save changes"));
    expect(
      await screen.findByText("Mapping saved · version 4"),
    ).toBeInTheDocument();
    expect(saveMap.mock.calls[0]?.[2].ifMatch).toBe('"3"');
    expect(saveKpi.mock.calls[0]?.[2]).toEqual({ better: "lower" });
    expect(saveKpi.mock.calls[0]?.[3].ifMatch).toBe('"2"');
  });

  it("J8 explains each KPI formula", async () => {
    setJ8Controls("fileFormatsRateWithoutCounters");
    renderJ8();
    expect(
      await screen.findByText("Mean weighted by Data traffic, approximate"),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("Not needed: the counters are mapped").length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByText("Available time ÷ period time"),
    ).toBeInTheDocument();
    await choose("Kind of Data traffic", "Level");
    expect(
      await screen.findByText(
        "Map a volume KPI first, such as traffic or attempts",
      ),
    ).toBeInTheDocument();
  });

  it("J8 is view only without sources.manage", async () => {
    setJ8Controls(undefined, "engineer");
    renderJ8();
    expect(
      await screen.findByText("Workspace admins can change the mapping."),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("combobox")).toHaveLength(1);
    expect(screen.getByRole("combobox", { name: "Show" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Save changes" }),
    ).not.toBeInTheDocument();
  });

  it("J8 returns to setup and guards unsaved changes", async () => {
    const { unsaved } = renderJ8("?from=setup");
    expect(
      await screen.findByRole("link", { name: "Back to setup" }),
    ).toHaveAttribute("href", expect.stringContaining("/setup"));
    await choose(
      "Maps to, for column Call Drop Rate (%)",
      "Ignore this column",
    );
    await waitFor(() => expect(unsaved.getState().dirty.size).toBe(1));
  });

  it("J8 shows its conflict and error states", async () => {
    setJ8Controls("fileFormatsSaveConflict");
    renderJ8();
    await choose(
      "Maps to, for column Call Drop Rate (%)",
      "Ignore this column",
    );
    await userEvent.setup().click(await button("Save changes"));
    expect(
      await screen.findByText("This mapping changed since you opened it."),
    ).toBeInTheDocument();
    await userEvent.setup().click(await button("Save changes"));
    expect(
      await screen.findByText("Mapping saved · version 5"),
    ).toBeInTheDocument();
  });

  it("J8 keeps the input after a partial save", async () => {
    setJ8Controls("fileFormatsSavePartial");
    renderJ8();
    await choose(
      "Maps to, for column Call Drop Rate (%)",
      "Ignore this column",
    );
    await choose("Better when, for DL throughput", "Lower");
    await userEvent.setup().click(await button("Save changes"));
    expect(
      await screen.findByText(
        /The mapping saved; the rest are still in the form/,
      ),
    ).toBeInTheDocument();
  });

  it("J8 shows the KPI formulas' own error", async () => {
    setJ8Controls("fileFormatsKpisFail");
    renderJ8();
    expect(
      await screen.findByText("Couldn't load the KPI formulas"),
    ).toBeInTheDocument();
    expect(screen.getByText("16 of 16 columns mapped")).toBeInTheDocument();
  });

  it("J8 shows the mapping's error", async () => {
    setMockControls({ rolePreset: "workspace_admin", scenario: "error" });
    renderJ8();
    expect(
      await screen.findByText("Couldn't load the mapping"),
    ).toBeInTheDocument();
  });

  it("J8 fixes a file that couldn't be read and loads it again", async () => {
    setJ8Controls("fileFormatsNotRecognised");
    renderJ8();
    expect(
      await screen.findByText(
        "CellScribe couldn't read KPI_NR_18Nov_new.xlsx.",
      ),
    ).toBeInTheDocument();
    await choose("Maps to, for column DATE_ID", "Date");
    await choose("Maps to, for column NE_NAME", "Cell name");
    await choose("Maps to, for column DL_THRP_MBPS", "DL throughput · value");
    await userEvent.setup().click(await button("Save changes"));
    await userEvent.setup().click(await button("Load KPI_NR_18Nov_new.xlsx"));
    expect(
      await screen.findByText("Loading KPI_NR_18Nov_new.xlsx"),
    ).toBeInTheDocument();
    expect(targetOf("DATE_ID")).toBeDefined();
  });
});
// J8's unit tests (J8 §13, AC 4 to 10): test, save with If-Match, formulas, view only, the guard, conflict and errors.

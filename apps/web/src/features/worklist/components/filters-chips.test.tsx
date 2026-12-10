import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MockControls } from "@/lib/mock/controls";

import { testFiltersWords } from "../mocks/worklist-page-test-kit";
import {
  renderWorklist,
  type RenderOptions,
  setWorklistControls,
  WS,
} from "../mocks/worklist-test-kit";
import { EMPTY_DRAFT } from "../schemas/issue-filters-schema";
import { IssueFilters } from "./filters-chips";
import { FiltersDrawer } from "./filters-drawer";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/issues",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };

function chips(
  options: RenderOptions = {},
  page: "worklist" | "network" = "worklist",
) {
  renderWorklist(
    <IssueFilters
      workspaceId={WS}
      page={page}
      day="2026-11-17"
      words={testFiltersWords}
    />,
    options,
  );
}

function drawer(
  controls: Partial<MockControls> = {},
  page: "worklist" | "network" = "worklist",
) {
  setWorklistControls(controls);
  const onApply = vi.fn();
  const onClose = vi.fn();
  renderWorklist(
    <FiltersDrawer
      workspaceId={WS}
      page={page}
      day="2026-11-17"
      words={testFiltersWords}
      filters={{ ...EMPTY_DRAFT, severity: ["critical"] }}
      focus={null}
      onApply={onApply}
      onClose={onClose}
    />,
  );
  return { onApply, onClose };
}

const dialog = () => screen.findByRole("dialog", { name: "Filters" }, WAIT);

beforeEach(() => setWorklistControls());

describe("O15 filters", () => {
  it("O15 opens with the current filters", async () => {
    drawer();
    const box = await dialog();
    expect(
      within(box).getByRole("checkbox", { name: "Critical" }),
    ).toBeChecked();
    expect(
      within(box).getByRole("checkbox", { name: "Major" }),
    ).not.toBeChecked();
    expect(
      await within(box).findByRole("checkbox", { name: "n78" }, WAIT),
    ).toBeVisible();
  });

  it("O15 changes a filter from its dropdown", async () => {
    const onUrlUpdate = vi.fn();
    chips({ search: "?band=n78", onUrlUpdate });
    const band = await screen.findByRole("button", { name: "Band" }, WAIT);
    expect(band).toHaveTextContent("n78");
    await userEvent.click(band);
    await userEvent.click(await screen.findByRole("menuitemcheckbox", { name: /n41/ }, WAIT));
    await waitFor(() => expect(onUrlUpdate.mock.calls.at(-1)?.[0].queryString).toContain("n41"));
  });

  it("O15 opens the drawer from Add filter", async () => {
    chips();
    await userEvent.click(await screen.findByRole("button", { name: "Add filter" }, WAIT));
    expect(await dialog()).toBeVisible();
  });

  it("O15 shows each page's fields", async () => {
    drawer({}, "network");
    const box = await dialog();
    expect(within(box).getByRole("group", { name: "Period" })).toBeVisible();
    expect(within(box).queryByText("Group")).toBeNull();
  });

  it("O15 drops a draft on cancel", async () => {
    const { onApply, onClose } = drawer();
    const box = await dialog();
    await userEvent.click(within(box).getByRole("checkbox", { name: "Major" }));
    await userEvent.click(within(box).getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();
  });

  it("O15 clears every filter", async () => {
    const { onApply } = drawer();
    const box = await dialog();
    await userEvent.click(
      within(box).getByRole("button", { name: "Clear all" }),
    );
    await userEvent.click(
      within(box).getByRole("button", { name: "Apply filters" }),
    );
    await waitFor(() =>
      expect(onApply).toHaveBeenCalledWith(
        expect.objectContaining({ severity: [], band: [] }),
      ),
    );
  });

  it("O15 removes one filter from its dropdown", async () => {
    const onUrlUpdate = vi.fn();
    chips({ search: "?severity=critical&band=n78", onUrlUpdate });
    await userEvent.click(await screen.findByRole("button", { name: "Severity" }, WAIT));
    await userEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Critical" }, WAIT));
    await waitFor(() => expect(onUrlUpdate.mock.calls.at(-1)?.[0].queryString).not.toContain("severity"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("O15 shows each list's state", async () => {
    drawer({ variants: { worklist: "filterBandsFail" } });
    const box = await dialog();
    expect(
      await within(box).findByText("Couldn't load the bands.", {}, WAIT),
    ).toBeVisible();
    expect(
      within(box).getByRole("checkbox", { name: "Critical" }),
    ).toBeVisible();
  });

  it("O15 drops filters that no longer apply", async () => {
    renderWorklist(
      <IssueFilters
        workspaceId={WS}
        page="worklist"
        day={null}
        words={testFiltersWords}
        ignored={["band"]}
      />,
      { search: "?band=n99" },
    );
    expect(
      await screen.findByText(testFiltersWords.own.unknown, {}, WAIT),
    ).toBeVisible();
  });
});
// O15's tests: the draft opening with the filters, chips, each page's fields, cancel, clear all, removal, list states and unknown values.

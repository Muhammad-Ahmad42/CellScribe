import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";

import {
  FACT,
  figureDialog,
  OPEN,
  renderFigure,
  WAIT,
} from "../mocks/figure-source-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/issues",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

beforeAll(() => {
  Element.prototype.scrollIntoView = () => undefined;
});

const open = async (
  variant?: string,
  extra: Parameters<typeof renderFigure>[0] = {},
) => {
  const id = extra.factId ?? FACT;
  renderFigure({ search: `figure=${id}`, variant, ...extra });
  return figureDialog(/Source of|Figure source/);
};

describe("O5 what is no longer kept", () => {
  it.each([
    ["factFileRemoved", "The file is no longer kept."],
    ["factRowsRemoved", "The rows are no longer kept."],
    ["factReplaced", "A corrected file replaced these rows."],
    ["factApproximate", "Approximate."],
  ])("O5 says what is no longer kept: %s", async (variant, lead) => {
    const dialog = await open(variant);
    expect(await within(dialog).findByText(lead)).toBeVisible();
    expect(dialog).toHaveTextContent("sha256");
  });

  it("O5 keeps the figure when the rows are gone", async () => {
    const dialog = await open("factRowsRemoved");
    await within(dialog).findByText("The rows are no longer kept.");
    expect(within(dialog).queryByText("Source rows")).toBeNull();
    expect(dialog).toHaveTextContent("PSCell change success = successes");
  });

  it("O5 names both loads of a replaced figure", async () => {
    const dialog = await open("factReplaced");
    expect(dialog).toHaveTextContent("· replaced");
    expect(dialog).toHaveTextContent("KPI_NR_17Nov_corrected.xlsx");
  });
});

describe("O5 never shows a missing value as zero", () => {
  it("O5 never shows a missing value as zero: dash and reason", async () => {
    const dialog = await open("factMissingValue");
    expect(
      await within(dialog).findByText(/No value: \/0 in the source/),
    ).toBeVisible();
    expect(dialog).not.toHaveTextContent("0.0%");
    expect(dialog).not.toHaveTextContent("Calculation");
  });

  it("O5 shows partial coverage", async () => {
    const dialog = await open(undefined, { factId: "kpi_value.Pd21Of24" });
    expect(
      await within(dialog).findByText("Part of the day is missing."),
    ).toBeVisible();
    expect(dialog).toHaveTextContent("21 of 24 hours");
  });
});

describe("O5 pages through source rows", () => {
  it("O5 pages through source rows", async () => {
    const user = userEvent.setup();
    const dialog = await open("factBaseline");
    const more = await within(dialog).findByRole("button", {
      name: "Show more rows, 31 left",
    });
    expect(dialog.querySelectorAll("tbody tr")).toHaveLength(25);
    await user.click(more);
    await waitFor(() =>
      expect(dialog.querySelectorAll("tbody tr")).toHaveLength(50),
    );
    expect(screen.getByRole("status")).toHaveTextContent("25 more rows");
  });

  it("O5 keeps the rows shown when more rows fail", async () => {
    const user = userEvent.setup();
    const dialog = await open("factMoreFails", {
      factId: "baseline.Lm3Rt8Wq",
    });
    await user.click(
      await within(dialog).findByRole("button", { name: /Show more rows/ }),
    );
    expect(
      await screen.findByText("Couldn't load more rows.", {}, WAIT),
    ).toBeVisible();
    expect(dialog.querySelectorAll("tbody tr")).toHaveLength(25);
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
  });
});

describe("O5 error forms", () => {
  it.each([
    ["factNotFound", "No figure matches this link"],
    ["factGone", "This figure's source is no longer kept"],
  ])("O5 shows its error forms: %s", async (variant, lead) => {
    const dialog = await open(variant);
    expect(await within(dialog).findByText(lead)).toBeVisible();
    expect(
      within(dialog).getAllByRole("button", { name: "Close" }).length,
    ).toBeGreaterThan(0);
  });

  it("O5 shows 410 with its date", async () => {
    const dialog = await open("factGone");
    expect(await within(dialog).findByText(/removed on .*2026/)).toBeVisible();
  });

  it("O5 shows 403", async () => {
    const dialog = await open(undefined, { scenario: "no_permission" });
    expect(
      await within(dialog).findByText("You can't see this figure's source"),
    ).toBeVisible();
  });

  it("O5 offers Retry with its reference on an error", async () => {
    const dialog = await open(undefined, { scenario: "error" });
    expect(
      await within(dialog).findByText("Couldn't load this figure's source"),
    ).toBeVisible();
    expect(dialog).toHaveTextContent(/Reference/);
    expect(within(dialog).getByRole("button", { name: "Retry" })).toBeVisible();
  });
});

describe("O5 data health and focus", () => {
  it("O5 opens data health for the load", async () => {
    const dialog = await open();
    const link = await within(dialog).findByRole("link", {
      name: "Open data health for KPI_NR_17Nov.xlsx",
    });
    expect(link).toHaveAttribute(
      "href",
      expect.stringContaining("/loads/019a8c39"),
    );
  });

  it("O5 hides data health without loads.read", async () => {
    const dialog = await open(undefined, { preset: "care_agent" });
    await within(dialog).findByText(/computed by code/);
    expect(
      within(dialog).queryByRole("link", { name: /data health/ }),
    ).toBeNull();
  });

  it("O5 moves focus to the title and returns it to the opener", async () => {
    const user = userEvent.setup();
    const updates: string[] = [];
    renderFigure({ onUrlUpdate: (u) => updates.push(u.queryString) });
    const trigger = screen.getByRole("button", { name: OPEN });
    await user.click(trigger);
    const dialog = await figureDialog();
    await waitFor(() =>
      expect(within(dialog).getByRole("heading", { level: 2 })).toHaveFocus(),
    );
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(updates.at(-1)).toBe("");
  });

  it("O5 closes a shared address onto the page title", async () => {
    const user = userEvent.setup();
    const dialog = await open();
    await user.click(
      within(dialog).getAllByRole("button", { name: "Close" })[0]!,
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1 })).toHaveFocus(),
    );
  });
});
// Unit tests of O5: the fact, each kind, what is no longer kept, missing values, paging, errors, data health and focus.

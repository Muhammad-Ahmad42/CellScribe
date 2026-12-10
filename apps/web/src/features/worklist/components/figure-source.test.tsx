import { screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import {
  renderFigure,
  figureDialog,
  FACT,
} from "../mocks/figure-source-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/issues",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

beforeAll(() => {
  Element.prototype.scrollIntoView = () => undefined;
});

const open = async (variant?: string, factId = FACT) => {
  renderFigure({ search: `figure=${factId}`, variant });
  return figureDialog();
};

describe("O5 facts", () => {
  it("O5 shows the computed fact and its chain", async () => {
    const dialog = await open();
    expect(dialog).toHaveTextContent("Source of 51.5%");
    for (const text of [
      "51.5% · computed by code",
      "PSCell change success = successes ÷ attempts",
      "5,118 ÷ 9,930 = 51.5%",
      "NR_0412_2 · 17 Nov 2026, 00:00–23:59",
      "24 of 24 hours",
      "KPI_NR_17Nov.xlsx · load 019a8c39",
      "sha256 3f7a9c2e",
      "Facts packet",
      "The numbers the text was written from",
    ]) {
      expect(dialog).toHaveTextContent(text);
    }
    expect(dialog).toHaveTextContent(/Times in /);
    expect(
      screen.getByRole("link", { name: /Open data health/ }),
    ).toBeVisible();
  });

  it.each([
    ["factBaseline", "The median of 54 of the 56 days", 25],
    ["factCount", "Counts", 22],
    ["factAggregate", "Availability = available time ÷ period time", 1],
    ["factAlarm", "X2 link alarm on site 0412", 1],
    ["factChange", "Tilt change on 12 cells", 0],
  ])("O5 shows each kind of fact: %s", async (variant, text, rows) => {
    const dialog = await open(variant);
    expect(await within(dialog).findByText(new RegExp(text))).toBeVisible();
    expect(dialog.querySelectorAll("tbody tr")).toHaveLength(
      Math.min(rows, 25),
    );
  });
});
// Unit tests of O5: the computed fact with its chain and each kind of fact.

import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { openEnergy, WAIT } from "../mocks/energy-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useParams: () => ({}),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(cleanup);

const shows = (text: string | RegExp) => screen.findByText(text, {}, WAIT);

describe("D13 states", () => {
  it("D13 shows not enough data without hourly data", async () => {
    openEnergy({ variant: "energyDailyOnly" });
    expect(await shows("Not enough data")).toBeTruthy();
    expect(await shows(/The advisor needs hourly data/)).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("D13 shows its states", async () => {
    openEnergy({ controls: { scenario: "empty" } });
    expect(await shows("No candidates yet")).toBeTruthy();
    cleanup();
    openEnergy({ controls: { scenario: "error" } });
    expect(await shows("Couldn't load the candidates")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
    cleanup();
    openEnergy({ controls: { scenario: "stale" } });
    expect(await shows("Candidates may be out of date.")).toBeTruthy();
    expect(
      await shows(/The last data arrived 16 Nov 2026 · 06:12/),
    ).toBeTruthy();
    cleanup();
    openEnergy({ controls: { scenario: "no_permission" } });
    expect(await shows(/access/i)).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("D13 shows a proposal that waits, and a KPI at risk", async () => {
    openEnergy({ variant: "energySent" });
    expect(
      (await screen.findAllByText("Waiting for approval", {}, WAIT)).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("button", { name: "Open proposal" }).length,
    ).toBeGreaterThan(0);
    cleanup();
    openEnergy({ variant: "energyAtRisk" });
    expect(
      (await screen.findAllByText("At risk", {}, WAIT)).length,
    ).toBeGreaterThan(0);
  });
});
// Tests D13's not-enough-data, empty, error, stale, no-permission, waiting and at-risk states.

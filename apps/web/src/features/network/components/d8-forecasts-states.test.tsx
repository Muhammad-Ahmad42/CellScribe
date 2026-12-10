import { cleanup, render, screen, within } from "@testing-library/react";
import type * as Motion from "motion/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { RouteGate } from "@/components/layout/route-gate";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { SessionProvider } from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { FORECAST_SOUTH_CLUSTER_ID } from "../mocks/forecast-groups.fixtures";
import {
  holdReferenceMorning,
  openForecasts,
  tableFrame,
  trendCard,
  WAIT,
} from "../mocks/forecast-test-kit";

const motion = vi.hoisted(() => ({ reduced: false }));

vi.mock("motion/react", async (original) => ({
  ...(await original<typeof Motion>()),
  useReducedMotion: () => motion.reduced,
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ workspaceId: NORTH.id }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const use = (scenario: string, variant?: string) =>
  setMockControls({
    overrides: { network: scenario as "default" },
    variants: variant ? { network: variant } : {},
  });

describe("D8 · Capacity forecast states", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
    motion.reduced = false;
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("D8 is not found with the flag off", async () => {
    const fake = fakeSession(meFixtures.mvpRelease);
    render(
      <SessionProvider service={fake.service}>
        <RouteGate
          id="network.forecasts"
          page="Capacity forecast"
          words={testAccessWords()}
        >
          <p>Forecast body</p>
        </RouteGate>
      </SessionProvider>,
    );
    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    expect(screen.queryByText("Forecast body")).toBeNull();
  });

  it("D8 shows its states", async () => {
    use("empty");
    openForecasts();
    const empty = within(await tableFrame());
    await empty.findByText("No forecast yet", {}, WAIT);
    expect(empty.getByRole("link", { name: "Open analyses" })).toBeVisible();
    expect(screen.queryByRole("complementary")).toBeNull();
  });

  it("D8 shows its empty group, too little history, stale and partial", async () => {
    use("empty");
    openForecasts({ search: `?group=${FORECAST_SOUTH_CLUSTER_ID}` });
    await screen.findByText("No forecast for South cluster", {}, WAIT);
    expect(
      screen.getByRole("button", { name: "Show all groups" }),
    ).toBeVisible();
    use("default", "forecastsNotEnoughHistory");
    await screen.findByText(/needs more weeks of daily data/, {}, WAIT);
    expect(
      screen.getByRole("link", { name: "Open data health" }),
    ).toBeVisible();
    use("stale");
    await screen.findByText("Stale data.", {}, WAIT);
    use("partial");
    await screen.findByText("4 cells have no recent data.", {}, WAIT);
  });

  it("D8 shows its error and no-permission states", async () => {
    use("error");
    openForecasts();
    const frame = within(await tableFrame());
    await frame.findByText("Couldn't load the forecast", {}, WAIT);
    expect(frame.getByText(/Nothing was lost/)).toBeVisible();
    expect(frame.getAllByRole("button", { name: "Retry" })).toHaveLength(2);
    expect(screen.getByText("Couldn't load the groups.")).toBeVisible();
    use("no_permission");
    await screen.findByText("You can't open this page", {}, WAIT);
  });

  it("D8 disables Open cell page with its reason", async () => {
    use("default", "forecastsCellPageWithheld");
    openForecasts();
    const card = within(await trendCard("NR_0291_3"));
    const open = card.getByRole("button", { name: "Open cell page" });
    expect(open).toHaveAttribute("aria-disabled", "true");
    const reason = card.getByText(
      "Needs the Engineer, Viewer or Field engineer role.",
    );
    expect(open.getAttribute("aria-describedby")).toContain(reason.id);
  });

  const chartIn = async () =>
    within(await trendCard("NR_0291_3")).findByRole(
      "img",
      { name: /^Downlink throughput on NR_0291_3/ },
      WAIT,
    );

  it("D8 draws the chart without motion under reduced motion", async () => {
    openForecasts();
    expect((await chartIn()).parentElement?.className).toContain("line-reveal");
    cleanup();
    motion.reduced = true;
    openForecasts();
    expect((await chartIn()).parentElement?.className).not.toContain(
      "line-reveal",
    );
  });
});
// Unit tests of D8's states (D8 §13, criteria 1, 9 and 11): flag off, empty, history, stale, partial, error, 403, withheld, motion.

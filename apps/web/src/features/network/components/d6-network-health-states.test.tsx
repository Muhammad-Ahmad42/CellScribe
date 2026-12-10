import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { doubles } from "@/components/data-viz/map-double";
import { RouteGate } from "@/components/layout/route-gate";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { SessionProvider } from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { HEALTH_NORTH_ID } from "../mocks/network-health-groups.fixtures";
import {
  holdReferenceMorning,
  lastQuery,
  openHealth,
  WAIT,
} from "../mocks/network-health-test-kit";

vi.mock("next/navigation", () => ({
  useParams: () => ({ workspaceId: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

vi.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}));

vi.mock("maplibre-gl", async () =>
  (await import("@/components/data-viz/map-double")).maplibreDouble(),
);

const use = (scenario: string, variant?: string) =>
  setMockControls({
    overrides: { network: scenario as "default" },
    variants: variant ? { network: variant } : {},
  });

describe("D6 · Network health states", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
    doubles.maps.length = 0;
    doubles.noWebgl = false;
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
    doubles.noWebgl = false;
  });

  it("D6 is not found with the flag off", async () => {
    const fake = fakeSession(meFixtures.mvpRelease);
    render(
      <SessionProvider service={fake.service}>
        <RouteGate
          id="network.health"
          page="Network health"
          words={testAccessWords()}
        >
          <p>Health body</p>
        </RouteGate>
      </SessionProvider>,
    );
    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    expect(screen.queryByText("Health body")).toBeNull();
  });

  it("D6 shows its states", async () => {
    use("empty");
    openHealth();
    await screen.findByText("No network data yet", {}, WAIT);
    expect(
      screen.getByText(
        "Network health fills after the first daily file is analysed.",
      ),
    ).toBeVisible();
    use("default", "networkHealthNoGroups");
    await screen.findByText("No groups yet", {}, WAIT);
    use("default", "networkHealthNoMatch");
    await screen.findByText("No cells match these filters", {}, WAIT);
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeVisible();
  });

  it("D6 shows its error with a retry", async () => {
    use("error");
    openHealth();
    await screen.findByText("Couldn't load the heatmap", {}, WAIT);
    expect(screen.getByText(/Nothing was lost/)).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: "Retry" }).length,
    ).toBeGreaterThan(0);
  });

  it("D6 shows its stale, partial and no-permission states", async () => {
    use("partial");
    openHealth();
    await screen.findByText("Some data is missing for 17 Nov 2026.", {}, WAIT);
    expect(
      screen.getByText(
        /Alarm data · Missing\. 3 of 4 files loaded; the heatmap may change\./,
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Open data health" }),
    ).toBeVisible();
    use("stale");
    await screen.findByText("Stale data.", {}, WAIT);
    expect(
      screen.getByText(/Last file 17 Nov 2026 · 06:12, usual time 06:00/),
    ).toBeVisible();
    use("no_permission");
    await screen.findByText("You can't open this page", {}, WAIT);
  });

  it("D6 says when a group no longer exists", async () => {
    use("default", "networkHealthUnknownGroup");
    openHealth({ search: `?group=${HEALTH_NORTH_ID}` });
    await screen.findByText("This group no longer exists", {}, WAIT);
    expect(screen.getByText("Show every group instead.")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Show all groups" }),
    ).toBeVisible();
  });

  it("D6 keeps the list when the map fails", async () => {
    openHealth({ search: "?view=map" });
    await screen.findByText("56 sites · worst first", {}, WAIT);
    await waitFor(() => expect(doubles.maps.length).toBeGreaterThan(0));
    const map = doubles.maps[doubles.maps.length - 1]!;
    act(() => map.fire("error", {}));
    await screen.findByText(
      "Couldn't load the map. The list still shows every site.",
      {},
      WAIT,
    );
    expect(screen.getAllByRole("button", { name: /^\d{4}/ })).toHaveLength(50);
  });

  it("D6 switches to the table when the browser has no WebGL", async () => {
    doubles.noWebgl = true;
    const onUrlUpdate = vi.fn();
    openHealth({ search: "?view=map", onUrlUpdate });
    await screen.findByRole("table", {}, WAIT);
    expect(lastQuery(onUrlUpdate)).toBe("?view=table");
    expect(screen.getAllByRole("status").map((s) => s.textContent)).toContain(
      "Showing the table",
    );
  });

  it("D6 reaches no WebGL through the switcher", async () => {
    use("default", "networkHealthNoWebgl");
    const onUrlUpdate = vi.fn();
    openHealth({ search: "?view=map", onUrlUpdate });
    await screen.findByRole("table", {}, WAIT);
    expect(lastQuery(onUrlUpdate)).toBe("?view=table");
    expect(doubles.maps).toHaveLength(0);
  });
});
// Unit tests of D6's states (D6 §13, criteria 1, 9 and 10): the flag off, its empty, error, stale, partial states and the map failing.

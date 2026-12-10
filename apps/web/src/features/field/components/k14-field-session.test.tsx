import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { doubles } from "@/components/data-viz/map-double";
import { setMockControls } from "@/lib/mock/controls";

import {
  AFTER_0174_ID,
  openSession,
  SESSION_IDS,
  WAIT,
  withSessionControls,
} from "../mocks/session-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));
vi.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}));
vi.mock("maplibre-gl", async () =>
  (await import("@/components/data-viz/map-double")).maplibreDouble(),
);

async function table(name: string) {
  return within(await screen.findByRole("table", { name }, WAIT));
}

describe("K14 · Field session", () => {
  withSessionControls();

  it("K14 shows a session's points on the map and in a table", async () => {
    openSession(SESSION_IDS.baseline0174);
    expect(
      await screen.findByRole(
        "heading",
        { level: 1, name: "Site 0174 · Standard test" },
        WAIT,
      ),
    ).toBeVisible();
    await waitFor(() => expect(doubles.maps.length).toBeGreaterThan(0), WAIT);
    for (const n of [1, 2, 3, 4]) {
      const found = await screen.findAllByRole(
        "button",
        { name: `Point ${n}` },
        WAIT,
      );
      expect(found.length).toBeGreaterThan(0);
    }
    expect(screen.getByText("© OpenStreetMap contributors")).toBeVisible();
    expect(screen.getByText("4 points")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Table" }));
    const places = await table("Places and radio readings");
    expect(places.getAllByRole("row")).toHaveLength(5);
    expect(places.getByText("24.7012, 46.6620")).toBeVisible();
    expect(places.getByText("±6 m")).toBeVisible();
    expect(places.getAllByText("NR_0174_2 · PCI 311 · n78")).toHaveLength(2);
    expect(places.getByText("−94 dBm")).toBeVisible();
    expect(places.getByText("−11.5 dB")).toBeVisible();
    expect(places.getByText("9.0 dB")).toBeVisible();
  });

  it("K14 shows the results by point", async () => {
    openSession(SESSION_IDS.baseline0174, "view=table");
    const results = await table("Test results by point");
    for (const text of ["96.4 Mbps", "18.2 Mbps", "34 ms", "4 ms", "2.8 s"]) {
      expect(results.getAllByText(text)[0]).toBeVisible();
    }
    expect(results.getByText("The test didn't finish")).toBeInTheDocument();
    expect(
      screen.getByText("Against the workspace's speed-test server."),
    ).toBeVisible();
  });

  it("K14 shows a session still uploading", async () => {
    openSession(SESSION_IDS.arriving0233, "view=table");
    expect(
      await screen.findByText(
        /412 samples and 1 result so far, last data 08:36\./,
        {},
        WAIT,
      ),
    ).toBeVisible();
    expect(
      screen.getByText("This session is still uploading from the phone."),
    ).toBeVisible();
    expect(screen.getByText("Arriving")).toBeVisible();
    const results = await table("Tests along the route");
    expect(results.getAllByText("Not uploaded yet").length).toBeGreaterThan(0);
  });

  it("K14 shows what has not arrived at all", async () => {
    setMockControls({ variants: { field: "sessionArrivingEmpty" } });
    openSession(SESSION_IDS.arriving0233);
    expect(
      await screen.findByText(
        "Nothing from this session has arrived yet",
        {},
        WAIT,
      ),
    ).toBeVisible();
    const download = screen.getByRole("button", {
      name: "Download the results",
    });
    expect(download).toHaveAttribute("aria-disabled", "true");
  });

  it("K14 shows the verdict the session joins", async () => {
    openSession(SESSION_IDS.baseline0174);
    expect(
      await screen.findByText("Waiting for the window", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByText(
        "CellScribe judges this change on 21 Nov 2026 · 07:00 Asia/Riyadh.",
      ),
    ).toBeVisible();
    expect(
      screen.getByText("CR-2291 · X2 link repaired on ring R-12"),
    ).toBeVisible();
    expect(screen.getByText("No session yet")).toBeVisible();
    expect(
      screen.getAllByRole("link", { name: "Open the change" }).length,
    ).toBeGreaterThan(0);
  });

  it("K14 shows the verdict the session joins once it is judged", async () => {
    openSession(AFTER_0174_ID);
    const card = await screen.findByRole(
      "region",
      { name: "Change validation" },
      WAIT,
    );
    expect(within(card).getByText("Passed")).toBeVisible();
    expect(within(card).getByText("17 Nov, Hamza Qureshi")).toBeVisible();
    const link = within(card).getByRole("link", { name: "Open session" });
    expect(link).toHaveAttribute(
      "href",
      expect.stringContaining(SESSION_IDS.baseline0174),
    );
    const rows = within(card).getByRole("table", {
      name: "These points before and after",
    });
    expect(within(rows).getByText("+21.9 Mbps")).toBeVisible();
  });

  it("K14 shows each verdict state", async () => {
    const cases: [string, string][] = [
      ["sessionAfterFailed", "This change failed."],
      [
        "sessionAfterNotEnough",
        "The reasons are on the change. CellScribe does not guess.",
      ],
      [
        "sessionAfterChecking",
        "Comparing before and after. The verdict shows here when it is ready.",
      ],
    ];
    for (const [variant, text] of cases) {
      setMockControls({ variants: { field: variant } });
      const view = openSession(AFTER_0174_ID);
      expect(await screen.findByText(text, {}, WAIT)).toBeVisible();
      view.unmount();
    }
  });

  it("K14 pages a route's readings", async () => {
    openSession(SESSION_IDS.routeRiverside, "view=table");
    expect(
      await screen.findByText("Showing 50 of 612 readings", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByText("This phone reports only the LTE anchor in NSA mode."),
    ).toBeVisible();
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Show more" }));
    expect(
      await screen.findByText("Showing 100 of 612 readings", {}, WAIT),
    ).toBeVisible();
  });
});
// Unit tests of K14 Field session: the map's points and table, the results, a session still uploading, the verdict and a route's readings.

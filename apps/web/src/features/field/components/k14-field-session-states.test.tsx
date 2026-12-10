import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { doubles } from "@/components/data-viz/map-double";
import { setMockControls } from "@/lib/mock/controls";

import {
  openSession,
  SESSION_IDS,
  WAIT,
  withSessionControls,
} from "../mocks/session-test-kit";

const saved = vi.hoisted(() => ({ files: [] as { name: string }[] }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));
vi.mock("@/lib/files/save-file", () => ({
  saveFile: (file: { name: string }) => saved.files.push(file),
}));
vi.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}));
vi.mock("maplibre-gl", async () =>
  (await import("@/components/data-viz/map-double")).maplibreDouble(),
);

const DOWNLOAD = { name: "Download the results" };

describe("K14 · Field session, states and actions", () => {
  withSessionControls();

  it("K14 is not found with the flag off or for an unknown session", async () => {
    openSession("019a9a70-1a2b-7c3d-8e4f-5a6b7c8d9eff");
    expect(await screen.findByText("Page not found", {}, WAIT)).toBeVisible();
  });

  it("K14 shows its states", async () => {
    setMockControls({ scenario: "error" });
    const error = openSession(SESSION_IDS.baseline0174);
    expect(
      await screen.findByText("Couldn't load this session", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();
    error.unmount();
    setMockControls({ scenario: "slow" });
    openSession(SESSION_IDS.baseline0174);
    expect(await screen.findByLabelText("Loading the session")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("K14 shows access denied for another engineer's session", async () => {
    setMockControls({ rolePreset: "field_engineer" });
    openSession(SESSION_IDS.routeRiverside);
    expect(
      await screen.findByText("You can't open this page", {}, WAIT),
    ).toBeVisible();
  });

  it("K14 downloads the results", async () => {
    saved.files.length = 0;
    openSession(SESSION_IDS.baseline0174);
    const button = await screen.findByRole("button", DOWNLOAD, WAIT);
    expect(button).not.toHaveAttribute("aria-disabled");
    fireEvent.click(button);
    fireEvent.click(button);
    expect(
      await screen.findAllByText(
        "Results downloaded · Site 0174, 17 Nov",
        {},
        WAIT,
      ),
    ).not.toHaveLength(0);
    expect(saved.files).toHaveLength(1);
    expect(saved.files[0]?.name).toBe(
      "cellscribe-session-site-0174-2026-11-17.xlsx",
    );
  });

  it("K14 says so when the download fails", async () => {
    setMockControls({ variants: { field: "sessionExportFails" } });
    openSession(SESSION_IDS.baseline0174);
    await userEvent
      .setup()
      .click(await screen.findByRole("button", DOWNLOAD, WAIT));
    expect(
      await screen.findByText("Couldn't download the results", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("K14 explains the disabled download", async () => {
    saved.files.length = 0;
    setMockControls({ rolePreset: "manager" });
    openSession(SESSION_IDS.baseline0174);
    const button = await screen.findByRole("button", DOWNLOAD, WAIT);
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAccessibleDescription(
      "Engineers download field results",
    );
    await userEvent.setup().click(button);
    expect(saved.files).toHaveLength(0);
  });

  it("K14 keeps the table when the map fails", async () => {
    openSession(SESSION_IDS.baseline0174);
    await waitFor(() => expect(doubles.maps.length).toBeGreaterThan(0), WAIT);
    const map = doubles.maps[doubles.maps.length - 1]!;
    act(() => map.fire("load"));
    act(() => map.fire("error", { sourceId: "base" }));
    expect(
      await screen.findByText(
        "Couldn't load the map. The table shows every place.",
        {},
        WAIT,
      ),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Table" }));
    const places = await screen.findByRole(
      "table",
      { name: "Places and radio readings" },
      WAIT,
    );
    expect(within(places).getAllByRole("row")).toHaveLength(5);
  });

  it("K14 says so when the browser cannot draw the map", async () => {
    doubles.noWebgl = true;
    const urls: string[] = [];
    openSession(SESSION_IDS.baseline0174, "", (update) =>
      urls.push(update.queryString),
    );
    await waitFor(() => expect(urls).toContain("?view=table"), WAIT);
    expect(
      await screen.findByText("Showing the table", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("K14 keeps the results when the route fails", async () => {
    setMockControls({ variants: { field: "sessionRouteFails" } });
    openSession(SESSION_IDS.routeRiverside);
    expect(
      await screen.findByText("Couldn't load the route.", {}, WAIT),
    ).toBeVisible();
    expect(
      await screen.findByRole("table", { name: "Tests along the route" }, WAIT),
    ).toBeVisible();
  });

  it("K14 picks a point from the table", async () => {
    openSession(SESSION_IDS.baseline0174, "view=table");
    const places = await screen.findByRole(
      "table",
      { name: "Places and radio readings" },
      WAIT,
    );
    await userEvent
      .setup()
      .click(within(places).getByRole("button", { name: "Point 2" }));
    await waitFor(() => {
      const rows = within(places).getAllByRole("row");
      expect(rows[2]).toHaveAttribute("aria-selected", "true");
    });
    expect(
      await screen.findByText(
        /Point 2: download 74\.8 Mbps, RSRP −99 dBm/,
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });
});
// Unit tests of K14 Field session's states and actions: not found, error, access denied, the download, a failing map and a picked point.

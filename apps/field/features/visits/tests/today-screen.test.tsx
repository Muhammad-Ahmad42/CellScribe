import { fireEvent, screen } from "@testing-library/react-native";

import { useScenarioStore } from "@/lib/mock/scenario-store";
import type { Scenario } from "@/lib/mock/scenarios";
import { deviceSessionFixtures } from "@/lib/session/mocks/device-session.fixtures";
import { useSessionStore } from "@/lib/session/session-store";
import { useSyncStore } from "@/lib/sync/sync-store";
import { renderWithCopy } from "@/test/render";

import { visitIds } from "../mocks/visits.fixtures";
import { resetVisitsMock } from "../services/visits-service.mock";
import { useVisitsStore } from "../store/visits-store";
import { TodayScreen } from "../components/today-screen";

const mockRouter = { push: jest.fn(), navigate: jest.fn(), back: jest.fn() };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));

async function given(scenario: Scenario) {
  useScenarioStore.setState({ scenario, boot: "enrolled" });
  useSessionStore.setState({
    session: deviceSessionFixtures.enrolled,
    status: "enrolled",
  });
  useSyncStore.getState().reset();
  await useSyncStore.getState().load();
  await renderWithCopy(<TodayScreen />);
}

beforeEach(() => {
  resetVisitsMock();
  useVisitsStore.getState().reset();
  jest.clearAllMocks();
});

describe("K2 Today", () => {
  it("K2 lists today's visits in due order with time, site and reason", async () => {
    await given("default");
    expect(
      await screen.findByText("3 visits · times in Asia/Riyadh"),
    ).toBeTruthy();
    expect(screen.getByText("Wednesday 18 Nov · North region")).toBeTruthy();
    const rows = screen.getAllByRole("button", { name: /^\d\d:\d\d, Site/ });
    expect(rows.map((row) => row.props.accessibilityLabel)).toEqual([
      "09:30, Site 0412, Open issue on NR_0412_2.",
      "11:00, Site 0388, Complaint · Canal Street.",
      "14:00, Site 0174, Change validation.",
    ]);
    expect(screen.getByText("Synced 08:12 · 1 waiting for Wi-Fi")).toBeTruthy();
  });

  it("K2 opens the next visit not done", async () => {
    await given("default");
    await fireEvent.press(
      await screen.findByRole("button", { name: "Open next visit" }),
    );
    expect(mockRouter.push).toHaveBeenCalledWith(
      `/visits/${visitIds.site0412}`,
    );
  });

  it("K2 shows empty, stale and partial visits", async () => {
    await given("empty");
    expect(await screen.findByText("No visits today")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Check for visits" }),
    ).toBeTruthy();
    await screen.unmount();
    resetVisitsMock();
    useVisitsStore.getState().reset();
    await given("stale");
    expect(
      await screen.findByText(/Visits last updated 17 Nov · 16:05\./),
    ).toBeTruthy();
    await screen.unmount();
    resetVisitsMock();
    useVisitsStore.getState().reset();
    await given("partial");
    expect(await screen.findByText(/Details still downloading/)).toBeTruthy();
  });

  it("K2 shows the first download and its failures", async () => {
    await given("error");
    expect(await screen.findByText("Couldn't get your visits")).toBeTruthy();
    expect(
      screen.getByText("The server had a problem. Nothing was lost."),
    ).toBeTruthy();
    expect(
      screen.getByText("Reference 4bf92f3577b34da6a3ce929d0e0e4736"),
    ).toBeTruthy();
    await screen.unmount();
    useVisitsStore.getState().reset();
    useScenarioStore.setState({ scenario: "default" });
    await useVisitsStore.getState().pickVariant("notYetDownloaded");
    await renderWithCopy(<TodayScreen />);
    expect(await screen.findByText("Visits ready · 3 today")).toBeTruthy();
  });

  it("K2 stops syncing when access changes", async () => {
    await given("accessChanged");
    expect(
      await screen.findByText(/Your access to North region changed\./),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Check again" })).toBeTruthy();
    expect(
      screen.getAllByRole("button", { name: /^\d\d:\d\d, Site/ }),
    ).toHaveLength(3);
  });
});
// K2 tests on mock data: the visits in order, the next visit, empty, stale, partial, the first download, its failure and access changed.

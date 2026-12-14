import { fireEvent, screen } from "@testing-library/react-native";

import { useScenarioStore } from "@/lib/mock/scenario-store";
import type { Scenario } from "@/lib/mock/scenarios";
import { deviceSessionFixtures } from "@/lib/session/mocks/device-session.fixtures";
import { useSessionStore } from "@/lib/session/session-store";
import { useSyncQueueStore } from "@/lib/sync/sync-queue-store";
import { useSyncStore } from "@/lib/sync/sync-store";
import { renderWithCopy } from "@/test/render";

import { SyncScreen } from "./components/sync-screen";

jest.mock("expo-router", () => ({ useRouter: () => ({ push: jest.fn() }) }));

async function open(scenario: Scenario) {
  useScenarioStore.setState({ scenario, boot: "enrolled" });
  useSyncStore.getState().reset();
  useSyncQueueStore.getState().reset();
  useSessionStore.setState({ session: deviceSessionFixtures.enrolled });
  await renderWithCopy(<SyncScreen />);
  await screen.findByText("Sync queue");
}

const badge = () => useSyncStore.getState().summary?.failed_count;

describe("K8 sync queue", () => {
  it("K8 lists waiting items by session with their sizes", async () => {
    await open("default");
    expect(
      await screen.findByText("1 session waits on this phone · 1.3 MB"),
    ).toBeTruthy();
    expect(screen.getByText("Site 0614 · Standard test")).toBeTruthy();
    expect(screen.getByText("17 Nov · 16:35 to 17:07")).toBeTruthy();
    expect(screen.getByText("1,240 samples · 8 results · 1.3 MB")).toBeTruthy();
    expect(screen.getByText("Last synced today 08:12")).toBeTruthy();
    expect(
      screen.getByText("Uploads wait for Wi-Fi. Visits still download."),
    ).toBeTruthy();
    expect(
      screen.getByText("North region · times in Asia/Riyadh"),
    ).toBeTruthy();
  });

  it("K8 shows upload progress", async () => {
    await open("slow");
    expect(
      (
        await screen.findAllByText(
          "600 of 1,240 samples",
          {},
          { timeout: 3000 },
        )
      ).length,
    ).toBe(2);
    expect(screen.getAllByRole("progressbar")).toHaveLength(2);
  });

  it("K8 shows a failed item and retries it", async () => {
    await open("error");
    expect(await screen.findByText("1 item couldn't upload")).toBeTruthy();
    expect(
      screen.getByText(
        "The server refused these samples: their times fall outside the session.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByText("Reference 7c1e9a04b2d34f5e8a6b0c9d1e2f3a4b"),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Sent · Site 0614")).toBeTruthy();
    expect(badge()).toBe(0);
  });

  it("K8 syncs now, or says why it can't", async () => {
    await open("offline");
    expect(
      await screen.findByText(
        "No connection. Sync starts when the phone is back online.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Sync now" }).props.accessibilityState
        .disabled,
    ).toBe(true);
    await screen.unmount();
    await open("default");
    await fireEvent(
      await screen.findByLabelText("Upload on Wi-Fi only"),
      "valueChange",
      false,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Sync now" }));
    expect(
      await screen.findByText("Sync finished. Nothing waiting."),
    ).toBeTruthy();
    expect(screen.getByText("Nothing waiting")).toBeTruthy();
  });

  it("K8 warns of low space and a silent phone", async () => {
    await open("stale");
    expect(
      await screen.findByText(/No sync since 15 Nov · 08:12\./),
    ).toBeTruthy();
    expect(screen.getByText(/150 MB left\./)).toBeTruthy();
    expect(screen.getByText("Site 0614 · visit finished")).toBeTruthy();
  });

  it("K8 stops syncing when access changes", async () => {
    await open("accessChanged");
    expect(
      await screen.findByText(/Your access to North region changed/),
    ).toBeTruthy();
    expect(
      screen.getByText("Syncing stopped. Ask your admin to check your role."),
    ).toBeTruthy();
    expect(screen.getByText("Site 0614 · Standard test")).toBeTruthy();
  });

  it("K8 shows an incomplete session until the counts match", async () => {
    await open("partial");
    expect(
      await screen.findByText(
        "CellScribe has 1,000 of 1,240 samples for Site 0614. The phone sends the rest on its own.",
      ),
    ).toBeTruthy();
    expect(screen.getAllByText("Incomplete").length).toBeGreaterThan(0);
  });

  it("K8 shows an empty queue", async () => {
    await open("empty");
    expect(
      await screen.findByText("Everything on this phone is with CellScribe."),
    ).toBeTruthy();
    expect(screen.getByText("Nothing waiting")).toBeTruthy();
    expect(screen.getByText("Synced")).toBeTruthy();
  });
});
// K8 tests on mock data: waiting, uploading, failed and retried, sync now and offline, banners, access changed, incomplete and empty.

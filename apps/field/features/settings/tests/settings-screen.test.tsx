import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import { useScenarioStore } from "@/lib/mock/scenario-store";
import type { Scenario } from "@/lib/mock/scenarios";
import { restartPhone } from "@/lib/session/restart";
import { useSessionStore } from "@/lib/session/session-store";
import { useSyncStore } from "@/lib/sync/sync-store";
import { resetStoredPreferences } from "@/lib/preferences/services/preferences-service.memory";
import { useThemeStore } from "@/lib/theme/theme-store";
import { renderWithCopy } from "@/test/render";

import { resetMockPermission } from "../services/notification-service.mock";
import { resetSettings } from "../store/settings-store";
import { SettingsScreen } from "../components/settings-screen";

const mockRouter = { push: jest.fn(), navigate: jest.fn(), back: jest.fn() };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));

function last<T>(items: T[]): T {
  const item = items[items.length - 1];
  if (item === undefined) throw new Error("No match");
  return item;
}

async function openWith(scenario: Scenario) {
  useScenarioStore.setState({ scenario, boot: "enrolled" });
  await restartPhone();
  await useSyncStore.getState().load();
  await renderWithCopy(<SettingsScreen />);
  await screen.findByText("Settings");
}

beforeEach(() => {
  resetSettings();
  resetMockPermission();
  resetStoredPreferences();
  useThemeStore.setState({ theme: "daylight" });
  jest.clearAllMocks();
});

describe("K9 settings", () => {
  it("K9 shows the settings, account and phone", async () => {
    await openWith("empty");
    expect(
      screen.getByText("North region · times in Asia/Riyadh"),
    ).toBeTruthy();
    expect(await screen.findByText("Hamza Qureshi")).toBeTruthy();
    expect(screen.getByText("Field engineer")).toBeTruthy();
    expect(screen.getByText("Pixel 8")).toBeTruthy();
    expect(screen.getByText("Android 14")).toBeTruthy();
    expect(screen.getByText("16 Nov 2026 · 08:12")).toBeTruthy();
    expect(screen.getByText("Today 08:31")).toBeTruthy();
    expect(screen.getByText("North region speed test")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeEnabled();
  });

  it("K9 switches the theme", async () => {
    await openWith("empty");
    await fireEvent.press(screen.getByRole("radio", { name: "Dark" }));
    expect(useThemeStore.getState().theme).toBe("midnight");
  });

  it("K9 explains a missing speed-test server", async () => {
    await openWith("partial");
    expect(
      await screen.findByText("Not set for North region. Ask your admin."),
    ).toBeTruthy();
  });

  it("K9 shows the notification permission", async () => {
    await openWith("noPermission");
    expect(
      await screen.findByRole("button", { name: "Open settings" }),
    ).toBeTruthy();
    await screen.unmount();
    resetSettings();
    await openWith("empty");
    await fireEvent.press(
      await screen.findByRole("button", { name: "Turn on notifications" }),
    );
    expect(await screen.findByText("On")).toBeTruthy();
  });

  it("K9 blocks sign-out while items wait, then syncs", async () => {
    await openWith("default");
    expect(
      screen.getByText("1 item hasn't synced yet.", { exact: false }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeDisabled();
    await fireEvent.press(screen.getByRole("button", { name: "Sync now" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Sign out" })).toBeEnabled(),
    );
  });

  it("K9 works offline", async () => {
    await openWith("offline");
    expect(await screen.findByText("Last checked 08:12.")).toBeTruthy();
    expect(
      screen.getAllByText("Signing out needs a connection", { exact: false })
        .length,
    ).toBeGreaterThan(0);
  });

  it("K9 shows changed access", async () => {
    await openWith("accessChanged");
    expect(
      await screen.findByText("Syncing stopped.", { exact: false }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sync now" })).toBeNull();
  });

  it("K9 confirms before signing out, and signs out on 204", async () => {
    await openWith("empty");
    await fireEvent.press(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByText("Sign out of CellScribe?")).toBeTruthy();
    await fireEvent.press(
      last(screen.getAllByRole("button", { name: "Stay signed in" })),
    );
    expect(useSessionStore.getState().status).toBe("enrolled");
    await fireEvent.press(screen.getByRole("button", { name: "Sign out" }));
    await fireEvent.press(
      last(await screen.findAllByRole("button", { name: "Sign out" })),
    );
    await waitFor(() =>
      expect(useSessionStore.getState().status).toBe("signedOut"),
    );
    expect(useSessionStore.getState().notice).toEqual({ reason: "signedOut" });
  });
});
// Tests for K9 Settings: the default rows, theme, missing server, permissions, blocked sign-out, offline, changed access and the sign-out.

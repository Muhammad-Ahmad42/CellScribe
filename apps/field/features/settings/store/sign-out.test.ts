import { useScenarioStore } from "@/lib/mock/scenario-store";
import { restartPhone } from "@/lib/session/restart";
import { useSessionStore } from "@/lib/session/session-store";

import { resetSettings, useSettingsStore } from "./settings-store";

async function signOutUnder(scenario: "stale" | "default" | "revoked") {
  useScenarioStore.setState({ scenario: "default", boot: "enrolled" });
  await restartPhone();
  useScenarioStore.setState({ scenario });
  await useSettingsStore.getState().signOut();
}

beforeEach(() => resetSettings());

describe("K9 sign-out", () => {
  it("K9 signs out and wipes the phone", async () => {
    await signOutUnder("default");
    expect(useSessionStore.getState().status).toBe("signedOut");
  });

  it("K9 deletes nothing when the sign-out times out", async () => {
    await signOutUnder("stale");
    expect(useSessionStore.getState().status).toBe("enrolled");
    expect(useSettingsStore.getState().signOutError?.type).toBe(
      "/problems/timeout",
    );
  });

  it("K9 handles a phone already removed", async () => {
    await signOutUnder("revoked");
    await Promise.resolve();
    expect(useSessionStore.getState().notice?.reason).toBe("revoked");
  });
});
// Tests for K9's sign-out action: the wipe after 204, nothing deleted on a time-out, and a phone already removed.

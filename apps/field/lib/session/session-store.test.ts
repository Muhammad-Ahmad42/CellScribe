import { useScenarioStore } from "@/lib/mock/scenario-store";

import { restartPhone } from "./restart";
import { useSessionStore } from "./session-store";

async function bootWith(
  scenario: Parameters<
    ReturnType<typeof useScenarioStore.getState>["setScenario"]
  >[0],
  boot: "notEnrolled" | "enrolled",
) {
  useScenarioStore.setState({ scenario, boot });
  await restartPhone();
  return useSessionStore.getState();
}

describe("the session guard", () => {
  it("opens sign-in with no device token, and the app with one", async () => {
    expect((await bootWith("default", "notEnrolled")).status).toBe("signedOut");
    expect((await bootWith("default", "enrolled")).status).toBe("enrolled");
  });

  it("opens /update for an app below the server's floor, and never wipes", async () => {
    const state = await bootWith("tooOld", "enrolled");
    expect(state.status).toBe("tooOld");
    expect(state.minAppVersion).toBe("1.3.0");
  });

  it("shows the removal notice after a revoked phone was wiped", async () => {
    const state = await bootWith("revoked", "enrolled");
    expect(state.status).toBe("signedOut");
    expect(state.notice).toEqual({
      reason: "revoked",
      workspaceName: "North region",
      deletedCount: 2,
    });
  });

  it("wipes on device-revoked and keeps the phone on device-expired", async () => {
    await bootWith("default", "enrolled");
    useSessionStore
      .getState()
      .handleProblem({
        type: "/problems/device-expired",
        title: "",
        status: 401,
      });
    expect(useSessionStore.getState().status).toBe("expired");
    useSessionStore
      .getState()
      .handleProblem({
        type: "/problems/device-revoked",
        title: "",
        status: 401,
      });
    await Promise.resolve();
    expect(useSessionStore.getState().status).toBe("signedOut");
  });
});
// Tests for the session guard's outcomes: sign-in, the app, /update, the removal notice, expiry and the wipe.

import { deviceSessionFixtures } from "@/lib/session/mocks/device-session.fixtures";
import { useSessionStore } from "@/lib/session/session-store";

import { followDeviceSession } from "./speed-test-pass";
import {
  currentSpeedTestServer,
  runFreshSpeedTest,
  type SpeedTestModule,
} from "./speedtest.device";

const enrolled = deviceSessionFixtures.enrolled;
const pass = (token: string, expires_at: string) => ({
  ...enrolled,
  speed_test_server: {
    name: "North region speed test",
    url: "https://speedtest.example.com",
    token,
    expires_at,
  },
});

const DONE = { state: "done", value: 236, jitter_ms: null, stop_reason: null };

function fakeModule(): SpeedTestModule {
  return {
    run: jest.fn(() => Promise.resolve(DONE)),
    cancel: jest.fn(),
    addListener: () => ({ remove: () => undefined }),
  };
}

let unfollow: () => void = () => undefined;

beforeEach(() => {
  useSessionStore.setState({ session: null });
  unfollow = followDeviceSession();
});

afterEach(() => unfollow());

describe("K5 speed-test pass from the device session", () => {
  it("K5 configures the server when the session loads", () => {
    useSessionStore.setState({ session: enrolled });
    expect(currentSpeedTestServer()).toEqual({
      url: "https://speedtest.example.com",
      token: "st-fixture-pass",
      expires_at: "2026-11-19T05:40:00Z",
    });
  });

  it("K5 clears the server when the session has none", () => {
    useSessionStore.setState({ session: enrolled });
    useSessionStore.setState({
      session: { ...enrolled, speed_test_server: null },
    });
    expect(currentSpeedTestServer()).toBeNull();
  });

  it("K5 refreshes the session before a test when the pass has expired", async () => {
    const refresh = jest.fn(async () => {
      useSessionStore.setState({
        session: pass("renewed", "2999-01-01T00:00:00Z"),
      });
    });
    useSessionStore.setState({
      session: pass("old", "2000-01-01T00:00:00Z"),
      refresh,
    });
    const module = fakeModule();
    const handle = runFreshSpeedTest(module, {
      kind: "download",
      onProgress: jest.fn(),
    });
    await expect(handle.done).resolves.toEqual(DONE);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(module.run).toHaveBeenCalledWith(
      "download",
      "https://speedtest.example.com",
      "renewed",
    );
  });

  it("K5 runs at once on a pass that is still valid", async () => {
    const refresh = jest.fn(async () => undefined);
    useSessionStore.setState({
      session: pass("valid", "2999-01-01T00:00:00Z"),
      refresh,
    });
    const module = fakeModule();
    await runFreshSpeedTest(module, { kind: "upload", onProgress: jest.fn() })
      .done;
    expect(refresh).not.toHaveBeenCalled();
    expect(module.run).toHaveBeenCalledWith(
      "upload",
      "https://speedtest.example.com",
      "valid",
    );
  });
});
// Tests the speed-test pass: configured on session load, cleared without a server, and renewed before a test once expired.

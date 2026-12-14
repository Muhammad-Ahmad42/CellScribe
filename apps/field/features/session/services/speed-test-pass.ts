import type { DeviceSession } from "@/lib/session/session-schema";
import { useSessionStore } from "@/lib/session/session-store";

import {
  configureSpeedTest,
  onExpiredPass,
  type SpeedTestServer,
} from "./speedtest.device";

export function passOf(session: DeviceSession | null): SpeedTestServer | null {
  const pass = session?.speed_test_server;
  if (!pass) return null;
  return { url: pass.url, token: pass.token, expires_at: pass.expires_at };
}

export function followDeviceSession(): () => void {
  const loaded = useSessionStore.getState().session;
  if (loaded) configureSpeedTest(passOf(loaded));
  onExpiredPass(() => useSessionStore.getState().refresh());
  return useSessionStore.subscribe((state, previous) => {
    if (state.session !== previous.session)
      configureSpeedTest(passOf(state.session));
  });
}
// Keeps the speed-test server in step with the device session: configured on load and refresh, cleared without one, renewed when expired.

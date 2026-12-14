import type { CachedDetails } from "../schemas/settings";

const enrolled: CachedDetails = {
  speed_test_server: {
    name: "North region speed test",
    url: "https://speedtest.example.com",
  },
  enrolled_at: "2026-11-16T05:12:00Z",
  server_name: "CellScribe",
  checked_at: "2026-11-18T05:12:00Z",
};

export const settingsFixtures = {
  enrolled,
  noSpeedTestServer: { ...enrolled, speed_test_server: null },
} satisfies Record<string, CachedDetails>;
// K9's device details: the speed-test server, the enrolment time and the server name, and the same with no speed-test server.

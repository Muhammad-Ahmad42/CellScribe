import type { DeviceSession, RemovalNotice } from "../session-schema";

const enrolled: DeviceSession = {
  device_id: "019a9a30-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  person: {
    id: "019a6e91-3c4d-7e5f-8a6b-7c8d9e0f1a01",
    name: "Hamza Qureshi",
    role: "field_engineer",
  },
  workspace: {
    id: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10",
    name: "North region",
    zone: "Asia/Riyadh",
  },
  device_name: "Pixel 8",
  capabilities: ["visits.read", "field_sessions.record", "devices.enroll"],
  flags: ["field"],
  min_app_version: "1.0.0",
  server_time: "2026-11-18T05:40:00Z",
  speed_test_server: {
    name: "North region speed test",
    url: "https://speedtest.example.com",
    token: "st-fixture-pass",
    expires_at: "2026-11-19T05:40:00Z",
  },
};

const revoked: RemovalNotice = {
  reason: "revoked",
  workspaceName: "North region",
  deletedCount: 2,
};

export const deviceSessionFixtures = {
  enrolled,
  tooOld: { ...enrolled, min_app_version: "1.3.0" },
  revoked,
  signedOut: { reason: "signedOut" } satisfies RemovalNotice,
  deviceToken: "fake-device-token-for-tests",
};
// Device session fixtures: Hamza Qureshi's Pixel 8 in North region with its speed-test pass, the too-old floor, and the removal notices.

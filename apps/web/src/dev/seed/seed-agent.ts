import { agentSettingsFixtures } from "@/features/email-agent/mocks/agent-settings.fixtures";
import { senderAllowlistFixtures } from "@/features/email-agent/mocks/sender-allowlist.fixtures";
import { MOCK_WORKSPACES } from "@/lib/session/mocks/mock-directory";

import type { SeedAgentSetting, SeedSender } from "./seed-agent-types";

const COMPANY_DOMAIN = "example.com";
const SMOKE_SENDER = {
  pattern: "@e1-ops.example",
  note: "Smoke-test operations desk",
  added_at: "2026-11-02T07:17:00Z",
};

export const agentSettings = (): SeedAgentSetting[] =>
  MOCK_WORKSPACES.map(({ id }) => ({
    workspace: id,
    inside_domains: [
      ...new Set([
        ...agentSettingsFixtures.northRegion.inside_domains,
        COMPANY_DOMAIN,
      ]),
    ],
  }));

const senderId = (space: number, serial: number) =>
  `019a8d44-5e6f-7a8b-9c0d-${space}${String(serial).padStart(11, "0")}`;

export function senderAllowlist(): SeedSender[] {
  const shared = [
    ...senderAllowlistFixtures.northRegion.map(
      ({ pattern, note, added_at }) => ({ pattern, note, added_at }),
    ),
    { ...SMOKE_SENDER },
  ];
  return MOCK_WORKSPACES.flatMap(({ id }, space) =>
    shared.map((entry, serial) => ({
      id: senderId(space, serial + 1),
      workspace: id,
      pattern: entry.pattern,
      kind: entry.pattern.startsWith("@")
        ? ("domain" as const)
        : ("address" as const),
      note: entry.note,
      added_at: entry.added_at,
    })),
  );
}
// The email agent's company domains and the sender allow-list of each demo workspace, from J10's fixtures plus the smoke sender.

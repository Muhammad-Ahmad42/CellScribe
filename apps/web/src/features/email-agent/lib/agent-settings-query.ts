import { parseAsString } from "nuqs";

export const AGENT_SETTINGS_TABS = ["agent", "approvers", "senders"] as const;

export type AgentSettingsTab = (typeof AGENT_SETTINGS_TABS)[number];

export const AGENT_SETTINGS_QUERY = { tab: parseAsString };

export const agentTabOf = (value: string | null): AgentSettingsTab =>
  value === "approvers" || value === "senders" ? value : "agent";
// J10's tab in the address (J10 §1): ?tab=approvers or ?tab=senders, absent for Agent, any other value read as Agent.

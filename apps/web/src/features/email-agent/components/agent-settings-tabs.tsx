"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { Tabs } from "@/components/ui/tabs";

import type { useAgentSettings } from "../hooks/use-agent-settings-reads";
import { useAgentSettingsTab } from "../hooks/use-agent-settings-tab";
import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { AgentPanel } from "./agent-panel";
import { ApproversPanel } from "./approvers-panel";
import { AttachmentsPanel } from "./attachments-panel";
import { SenderAllowlistCard } from "./sender-allowlist-card";

type AgentSettingsTabsProps = {
  words: AgentSettingsWords;
  access: AccessWords;
  workspaceId: string;
  zone: string;
  agent: ReturnType<typeof useAgentSettings>;
};

export function AgentSettingsTabs(props: AgentSettingsTabsProps) {
  const { words, agent } = props;
  const { tab, chooseTab } = useAgentSettingsTab();
  const items = [
    {
      value: "agent",
      label: words.tabs.agent,
      content: <AgentPanel {...props} read={agent} />,
    },
    {
      value: "approvers",
      label: words.tabs.approvers,
      content: <ApproversPanel {...props} />,
    },
    {
      value: "senders",
      label: words.tabs.senders,
      content: (
        <div className="flex flex-col gap-4">
          <SenderAllowlistCard {...props} />
          <AttachmentsPanel {...props} />
        </div>
      ),
    },
  ];
  return (
    <Tabs
      label={words.page.tabsLabel}
      items={items}
      value={tab}
      onValueChange={(value) => void chooseTab(value)}
      activationMode="automatic"
      className="flex min-w-0 flex-col gap-4"
      listClassName="max-tablet:overflow-x-auto"
    />
  );
}
// J10's three tabs (J10 §4, §12): Agent, Approvers, and Senders and attachments, the selected one in the address, behind the guard.

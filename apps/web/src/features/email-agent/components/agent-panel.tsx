"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";

import type { useAgentSettings } from "../hooks/use-agent-settings-reads";
import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { AgentForm } from "./agent-form";
import { SettingsSkeleton } from "./settings-skeleton";

type AgentPanelProps = {
  read: ReturnType<typeof useAgentSettings>;
  words: AgentSettingsWords;
  access: AccessWords;
  workspaceId: string;
};

export function AgentPanel({
  read,
  words,
  access,
  workspaceId,
}: AgentPanelProps) {
  const { resource, retry, store } = read;
  if (resource.data) {
    return (
      <AgentForm
        saved={resource.data}
        store={store}
        workspaceId={workspaceId}
        words={words}
      />
    );
  }
  if (resource.status === "error") {
    return (
      <PartError
        title={words.errors.agent}
        error={resource.error}
        access={access}
        onRetry={retry}
      />
    );
  }
  const { agent } = words;
  return (
    <SettingsSkeleton
      titles={[agent.levelTitle, agent.askTitle, agent.rulesTitle]}
    />
  );
}
// J10's Agent panel (J10 §8): the form once the settings arrive, its skeleton meanwhile, or its own error with Retry.

"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { AgentSettingsPageProps } from "./agent-settings-page";
import { AgentSettingsHeader } from "./agent-settings-header";
import { SettingsSkeleton } from "./settings-skeleton";

const page = createChunk<AgentSettingsPageProps>(async () => {
  const { AgentSettingsPage: loaded } = await import("./agent-settings-page");
  return loaded;
});

export function AgentSettingsPage(props: AgentSettingsPageProps) {
  const { words, access, workspaceId } = props;
  const { view, error, retry } = useChunk(page);
  if (view) return createElement(view, props);
  const { agent } = words;
  return (
    <div className="flex min-w-0 flex-col gap-page-region">
      <AgentSettingsHeader words={words.page} workspaceId={workspaceId} />
      {error ? (
        <PartError
          title={words.errors.agent}
          error={error}
          access={access}
          onRetry={retry}
        />
      ) : (
        <SettingsSkeleton
          titles={[agent.levelTitle, agent.askTitle, agent.rulesTitle]}
        />
      )}
    </div>
  );
}
// J10 in its chunk (P147): the header and the Agent tab's skeleton meanwhile, its own error with Retry if the code fails to load.

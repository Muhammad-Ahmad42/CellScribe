"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";
import { useZoneClock } from "@/lib/reads";
import { useCan } from "@/lib/session";

import { useAgentSettings } from "../hooks/use-agent-settings-reads";
import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { AgentSettingsHeader } from "./agent-settings-header";
import { AgentSettingsTabs } from "./agent-settings-tabs";

export type AgentSettingsPageProps = {
  workspaceId: string;
  words: AgentSettingsWords;
  access: AccessWords;
};

export function AgentSettingsPage(props: AgentSettingsPageProps) {
  const { workspaceId, words, access } = props;
  const agent = useAgentSettings(workspaceId);
  const { zone } = useZoneClock(workspaceId);
  const manages = useCan("agent_settings.manage");
  const names = useCan("approvers.manage");
  const denied = agent.resource.error;
  if (showsInPlace(denied)) {
    return (
      <FailedInPlace
        workspaceId={workspaceId}
        page={words.page.title}
        error={denied}
        access={access}
      />
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-page-region">
      <AgentSettingsHeader words={words.page} workspaceId={workspaceId} />
      {manages && names ? null : (
        <ViewOnlyBanner lead={words.page.viewOnlyLead}>
          {words.page.viewOnly}
        </ViewOnlyBanner>
      )}
      <AgentSettingsTabs {...props} agent={agent} zone={zone} />
    </div>
  );
}
// J10 Email agent settings (J10 §4): the header, the view-only banner, then the three tabs; A8 in place when the settings are refused.

"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";

import { useFileRules } from "../hooks/use-agent-settings-reads";
import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { AttachmentRulesCard } from "./attachment-rules-card";
import { SettingsSkeleton } from "./settings-skeleton";

type AttachmentsPanelProps = {
  words: AgentSettingsWords;
  access: AccessWords;
  workspaceId: string;
};

export function AttachmentsPanel(props: AttachmentsPanelProps) {
  const { words, access, workspaceId } = props;
  const { resource, retry, store } = useFileRules(workspaceId);
  if (resource.data) {
    return (
      <AttachmentRulesCard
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
        title={words.errors.fileRules}
        error={resource.error}
        access={access}
        onRetry={retry}
      />
    );
  }
  return <SettingsSkeleton titles={[words.files.title]} rows={3} />;
}
// J10's Attachments part (J10 §8): the rules once they arrive, their skeleton meanwhile, or their own error with Retry.

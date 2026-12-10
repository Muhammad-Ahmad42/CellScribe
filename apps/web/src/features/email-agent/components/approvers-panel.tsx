"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";

import { useApprovers } from "../hooks/use-agent-settings-reads";
import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { ApproversForm } from "./approvers-form";
import { SettingsSkeleton } from "./settings-skeleton";

type ApproversPanelProps = {
  words: AgentSettingsWords;
  access: AccessWords;
  workspaceId: string;
};

export function ApproversPanel(props: ApproversPanelProps) {
  const { words, access, workspaceId } = props;
  const { resource, retry, store } = useApprovers(workspaceId);
  if (resource.data) {
    return (
      <ApproversForm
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
        title={words.errors.approvers}
        error={resource.error}
        access={access}
        onRetry={retry}
      />
    );
  }
  const { approvers } = words;
  return (
    <SettingsSkeleton
      titles={[approvers.title, approvers.careTitle]}
      rows={3}
    />
  );
}
// J10's Approvers panel (J10 §8): the form once the approvers arrive, its skeleton meanwhile, or its own error with Retry.

"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { hrefFor } from "@/lib/navigation";

import { useAddSender } from "../hooks/use-add-sender";
import { useSenderAllowlistRead } from "../hooks/use-agent-settings-reads";
import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { editAccess } from "../lib/settings-access";
import { AddSenderForm } from "./add-sender-form";
import { SenderAllowlistBody } from "./sender-allowlist-body";
import { SettingsCard } from "./settings-card";
import { SettingsLink } from "./settings-link";

type SenderAllowlistCardProps = {
  words: AgentSettingsWords;
  access: AccessWords;
  workspaceId: string;
  zone: string;
};

export function SenderAllowlistCard(props: SenderAllowlistCardProps) {
  const { words, access, workspaceId } = props;
  const read = useSenderAllowlistRead(workspaceId);
  const { resource } = read;
  const adder = useAddSender({ store: read.store, workspaceId, words });
  const list = resource.data;
  const gate = list ? { withheld_actions: list.withheld } : null;
  const { allowed, reason } = editAccess(gate, "add");
  const quarantine = (
    <SettingsLink
      href={hrefFor("emailAgent.quarantine", { workspaceId })}
      label={words.senders.openQuarantine}
      capability="quarantine.read"
      size="sm"
    />
  );
  return (
    <SettingsCard
      title={words.senders.title}
      line={words.senders.line}
      end={quarantine}
      busy={resource.status === "loading"}
    >
      <AddSenderForm
        words={words.senders}
        api={adder}
        allowed={allowed}
        reason={reason}
      />
      {resource.status === "error" ? (
        <PartError
          title={words.errors.allowlist}
          error={resource.error}
          access={access}
          onRetry={read.retry}
          nested
        />
      ) : (
        <SenderAllowlistBody
          {...props}
          read={read}
          allowed={allowed}
          reason={reason}
        />
      )}
    </SettingsCard>
  );
}
// J10's Sender allowlist card (J10 §4): the head with Open quarantine, the add row, then the senders, their skeleton, empty or error.

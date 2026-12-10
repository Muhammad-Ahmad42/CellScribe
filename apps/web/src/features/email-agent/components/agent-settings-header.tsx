import { PageHeader } from "@/components/layout/page-header";
import { hrefFor } from "@/lib/navigation";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { SettingsLink } from "./settings-link";

type AgentSettingsHeaderProps = {
  words: AgentSettingsWords["page"];
  workspaceId: string;
};

export function AgentSettingsHeader({
  words,
  workspaceId,
}: AgentSettingsHeaderProps) {
  return (
    <PageHeader
      title={words.title}
      description={words.line}
      actions={
        <SettingsLink
          href={hrefFor("settings.auditLog", { workspaceId })}
          label={words.auditLink}
          capability="audit.read"
        />
      }
    />
  );
}
// J10's page header (J10 §4): the title and its line, and Open the audit log for those who may read it.

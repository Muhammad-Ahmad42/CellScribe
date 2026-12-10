"use client";

import type { GroupSetup } from "../hooks/use-approver-group";
import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { CARE_SUBJECT } from "../schemas/approvers-schema";
import { ApproverGroup } from "./approver-group";
import { SettingsCard } from "./settings-card";

type ComplaintAssigneesCardProps = Omit<
  GroupSetup,
  "path" | "subject" | "typeName" | "selectName" | "words"
> & {
  words: AgentSettingsWords["approvers"];
  allowed: boolean;
  reasonId?: string;
};

export function ComplaintAssigneesCard(props: ComplaintAssigneesCardProps) {
  const { words } = props;
  return (
    <SettingsCard title={words.careTitle} line={words.careLine}>
      <ApproverGroup
        {...props}
        path="care"
        subject={CARE_SUBJECT}
        legend={words.careTitle}
        typeName={words.careType}
        selectName={words.careSelectName}
        addLabel={words.careAdd}
      />
    </SettingsCard>
  );
}
// J10's care agents card (J10 §4, P67): the care agents who take new complaints in turn, added, removed and saved in order.

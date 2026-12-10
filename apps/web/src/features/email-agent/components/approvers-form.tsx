"use client";

import { useId } from "react";

import { RuleRow } from "@/components/ui/rule-row";
import type { ResourceStore } from "@/lib/store";

import { useApproversForm } from "../hooks/use-approvers-form";
import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { editAccess } from "../lib/settings-access";
import type { Approvers } from "../schemas/approvers-schema";
import { ApproverGroup } from "./approver-group";
import { ComplaintAssigneesCard } from "./complaint-assignees-card";
import { SettingsCard } from "./settings-card";
import { SettingsChangedBanner } from "./settings-changed-banner";
import { SettingsFormActions } from "./settings-form-actions";

type ApproversFormProps = {
  saved: Approvers;
  store: ResourceStore<Approvers>;
  workspaceId: string;
  words: AgentSettingsWords;
};

export function ApproversForm(props: ApproversFormProps) {
  const { saved, words, workspaceId } = props;
  const api = useApproversForm(props);
  const reasonId = useId();
  const { allowed, reason } = editAccess(saved);
  const text = words.approvers;
  const named = [
    ...saved.groups.flatMap(({ people }) => people),
    ...saved.complaint_assignees,
  ];
  const shared = {
    words: text,
    control: api.form.control,
    setValue: api.form.setValue,
    named,
    allowed,
    reasonId: reason ? reasonId : undefined,
    workspaceId,
  };
  const editable = saved.groups.filter((group) => group.editable);
  return (
    <form
      noValidate
      data-agent-settings-form=""
      className="flex flex-col gap-4"
      onSubmit={api.submit}
    >
      <SettingsChangedBanner
        words={words.form}
        shown={api.save.banner === "changed"}
      />
      <SettingsCard title={text.title} line={text.line}>
        {editable.map((group, index) => (
          <ApproverGroup
            key={group.subject_type}
            {...shared}
            path={`groups.${index}.people`}
            subject={group.subject_type}
            legend={group.label}
            defaultLine={group.default_label}
            typeName={group.label}
            selectName={text.selectName}
            addLabel={text.add}
          />
        ))}
        {saved.groups
          .filter((group) => !group.editable)
          .map((group) => (
            <RuleRow
              key={group.subject_type}
              item={group.label}
              approver={group.default_label}
              className="border-t"
            />
          ))}
      </SettingsCard>
      <ComplaintAssigneesCard {...shared} />
      {reason ? (
        <span id={reasonId} hidden>
          {reason}
        </span>
      ) : null}
      <SettingsFormActions
        words={words.form}
        banner={api.save.banner}
        busy={api.save.busy}
        dirty={api.dirty}
        allowed={allowed}
        reason={reason}
        onDiscard={api.discard}
      />
    </form>
  );
}
// J10's Approvers tab form (J10 §4): who approves what per type, list changes read only, the care agents, and the action row.

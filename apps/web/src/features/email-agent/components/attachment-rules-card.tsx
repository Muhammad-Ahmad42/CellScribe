"use client";

import { useId } from "react";
import { useWatch } from "react-hook-form";

import { fillTemplate } from "@/lib/format";
import type { ResourceStore } from "@/lib/store";

import { useFileRulesForm } from "../hooks/use-file-rules-form";
import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { editAccess } from "../lib/settings-access";
import type { FileRules } from "../schemas/file-rules-schema";
import { AttachmentRuleRow } from "./attachment-rule-row";
import { SettingsCard } from "./settings-card";
import { SettingsChangedBanner } from "./settings-changed-banner";
import { SettingsFormActions } from "./settings-form-actions";

type AttachmentRulesCardProps = {
  saved: FileRules;
  store: ResourceStore<FileRules>;
  workspaceId: string;
  words: AgentSettingsWords;
};

export function AttachmentRulesCard(props: AttachmentRulesCardProps) {
  const { saved, words } = props;
  const text = words.files;
  const api = useFileRulesForm(props);
  const reasonId = useId();
  const { allowed, reason } = editAccess(saved);
  const rows = useWatch({ control: api.form.control, name: "rules" });
  const noneAllowed = rows.every((row) => !row.allowed);
  const { max_files, max_depth, max_ratio } = saved.archive_limits;
  const limits = fillTemplate(text.limits, {
    files: max_files,
    depth: max_depth,
    ratio: max_ratio,
  });
  return (
    <form noValidate data-agent-settings-form="" onSubmit={api.submit}>
      <SettingsCard title={text.title} line={text.line}>
        <SettingsChangedBanner
          words={words.form}
          shown={api.save.banner === "changed"}
        />
        <div className="flex flex-col">
          {saved.rules.map((rule, index) => (
            <div key={rule.media_type} className="flex flex-col">
              <AttachmentRuleRow
                words={text}
                control={api.form.control}
                rule={rule}
                index={index}
                allowed={allowed}
                reasonId={reason ? reasonId : undefined}
              />
              {rule.media_type === "application/zip" ? (
                <p className="pb-3 text-meta text-text-muted">{limits}</p>
              ) : null}
            </div>
          ))}
        </div>
        {noneAllowed ? (
          <p className="text-meta text-text-muted">{text.noneAllowed}</p>
        ) : null}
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
      </SettingsCard>
    </form>
  );
}
// J10's Attachments card (J10 §4, §8): a row per type, the archive limits under the zip row, the none-allowed line and its action row.

"use client";

import type { FormEvent } from "react";

import type { ResourceStore } from "@/lib/store";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { focusFirstInvalid } from "../lib/focus-invalid";
import {
  type FileRules,
  fileRulesFormSchema,
  fileRulesUpdateOf,
  fileRuleValuesOf,
  type FileRuleValues,
} from "../schemas/file-rules-schema";
import { saveFileRules } from "../store/agent-settings-store";
import { useSettingsForm } from "./use-settings-form";
import { useSettingsSave } from "./use-settings-save";

type FileRulesFormOptions = {
  saved: FileRules;
  store: ResourceStore<FileRules>;
  workspaceId: string;
  words: AgentSettingsWords;
};

export function useFileRulesForm(options: FileRulesFormOptions) {
  const { saved, store, workspaceId, words } = options;
  const savedValues = fileRuleValuesOf(saved);
  const api = useSettingsForm<FileRuleValues>({
    draftName: null,
    schema: fileRulesFormSchema,
    saved: savedValues,
  });
  const save = useSettingsSave(words.form, store);
  const submit = (event: FormEvent<HTMLFormElement>) =>
    api.form.handleSubmit(
      (values) =>
        save.save({
          call: () =>
            saveFileRules(store, workspaceId, fileRulesUpdateOf(saved, values)),
          onFields: focusFirstInvalid,
          onSaved: (data) => {
            if (data) api.settle(fileRuleValuesOf(data));
          },
          saved: words.files.saved,
        }),
      focusFirstInvalid,
    )(event);
  const discard = () => {
    save.clear();
    api.settle(savedValues);
  };
  return { ...api, save, submit, discard };
}
// J10's Attachments form (J10 §7): every type's Switch and largest size in one PUT with If-Match, then the saved rows.

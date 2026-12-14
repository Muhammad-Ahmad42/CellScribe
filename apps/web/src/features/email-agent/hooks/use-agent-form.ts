"use client";

import type { FormEvent } from "react";

import type { AppError } from "@/lib/errors";
import type { ResourceStore } from "@/lib/store";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { refusedDomains } from "../lib/domain-rules";
import { focusFirstInvalid } from "../lib/focus-invalid";
import {
  type AgentSettings,
  agentFormSchema,
  agentUpdateOf,
  agentValuesOf,
} from "../schemas/agent-settings-schema";
import { saveAgentSettings } from "../store/agent-settings-store";
import { useSettingsForm } from "./use-settings-form";
import { useSettingsSave } from "./use-settings-save";

type AgentFormOptions = {
  saved: AgentSettings;
  store: ResourceStore<AgentSettings>;
  workspaceId: string;
  words: AgentSettingsWords;
};

export const AGENT_DRAFT = "email-agent.agent-settings";

export function useAgentForm(options: AgentFormOptions) {
  const { saved, store, workspaceId, words } = options;
  const savedValues = agentValuesOf(saved);
  const api = useSettingsForm({
    draftName: AGENT_DRAFT,
    schema: agentFormSchema,
    saved: savedValues,
  });
  const save = useSettingsSave(words.form, store);
  const onFields = (error: AppError) => {
    for (const index of refusedDomains(error.fields)) {
      api.form.setError(`domains.${index}`, { message: "domainRefused" });
    }
    focusFirstInvalid();
  };
  const submit = (event: FormEvent<HTMLFormElement>) =>
    api.form.handleSubmit(
      (values) =>
        save.save({
          call: () =>
            saveAgentSettings(store, workspaceId, agentUpdateOf(saved, values)),
          onFields,
          onSaved: (data) => {
            if (data) api.settle(agentValuesOf(data));
          },
          saved: words.agent.saved,
        }),
      focusFirstInvalid,
    )(event);
  const discard = () => {
    save.clear();
    api.settle(savedValues);
  };
  return { ...api, save, submit, discard };
}
// J10's Agent form (J10 §7): the changed fields in one PATCH with If-Match, then the saved values; Discard puts back what is saved.

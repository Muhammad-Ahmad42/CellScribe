"use client";

import type { FormEvent } from "react";

import type { AppError } from "@/lib/errors";
import type { ResourceStore } from "@/lib/store";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { focusFirstInvalid } from "../lib/focus-invalid";
import {
  type Approvers,
  approversFormSchema,
  approversUpdateOf,
  approversValuesOf,
  type ApproversValues,
} from "../schemas/approvers-schema";
import { saveApprovers } from "../store/approvers-store";
import { useSettingsForm } from "./use-settings-form";
import { useSettingsSave } from "./use-settings-save";

type ApproversFormOptions = {
  saved: Approvers;
  store: ResourceStore<Approvers>;
  workspaceId: string;
  words: AgentSettingsWords;
};

type RowPath = `groups.${number}.people.${number}.userId`;

const ROW = /^rows\.(\d+)\.user_ids\.(\d+)$/;

function refusedRows(error: AppError): RowPath[] {
  return Object.keys(error.fields).flatMap((field) => {
    const match = ROW.exec(field);
    if (!match) return [];
    const path: RowPath = `groups.${Number(match[1])}.people.${Number(match[2])}.userId`;
    return [path];
  });
}

export function useApproversForm(options: ApproversFormOptions) {
  const { saved, store, workspaceId, words } = options;
  const savedValues = approversValuesOf(saved);
  const api = useSettingsForm<ApproversValues>({
    draftName: null,
    schema: approversFormSchema,
    saved: savedValues,
  });
  const save = useSettingsSave(words.form, store);
  const onFields = (error: AppError) => {
    for (const path of refusedRows(error)) {
      api.form.setError(path, { message: "notAllowed" });
    }
    focusFirstInvalid();
  };
  const submit = (event: FormEvent<HTMLFormElement>) =>
    api.form.handleSubmit(
      (values) =>
        save.save({
          call: () =>
            saveApprovers(store, workspaceId, approversUpdateOf(values)),
          onFields,
          onSaved: (data) => {
            if (data) api.settle(approversValuesOf(data));
          },
          saved: words.approvers.saved,
        }),
      focusFirstInvalid,
    )(event);
  const discard = () => {
    save.clear();
    api.settle(savedValues);
  };
  return { ...api, save, submit, discard };
}
// J10's Approvers form (J10 §7): the whole form in one PUT with If-Match, a refused person's 422 placed under their Select.

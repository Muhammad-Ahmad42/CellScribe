"use client";

import { useId, useRef } from "react";
import {
  type Control,
  type UseFormSetValue,
  useFieldArray,
  useFormState,
  useWatch,
} from "react-hook-form";

import { fillTemplate } from "@/lib/format";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import {
  type Named,
  nameOf,
  optionsOf,
  rowErrorText,
} from "../lib/approver-text";
import type { ApproversValues, PersonRow } from "../schemas/approvers-schema";
import { useApproverCandidates } from "./use-agent-settings-reads";

export type PeoplePath = "care" | `groups.${number}.people`;

export interface GroupSetup {
  words: AgentSettingsWords["approvers"];
  control: Control<ApproversValues>;
  setValue: UseFormSetValue<ApproversValues>;
  path: PeoplePath;
  subject: string;
  typeName: string;
  selectName: string;
  named: readonly Named[];
  workspaceId: string;
}

const focusLater = (id: string) =>
  requestAnimationFrame(() => document.getElementById(id)?.focus());

function errorAt(errors: unknown, path: string, index: number) {
  const keys = [...path.split("."), String(index), "userId", "message"];
  let node: unknown = errors;
  for (const key of keys) {
    node = typeof node === "object" && node ? Reflect.get(node, key) : null;
  }
  return typeof node === "string" ? node : undefined;
}

export function useApproverGroup(setup: GroupSetup) {
  const { words, control, path, named, typeName } = setup;
  const id = useId();
  const addRef = useRef<HTMLButtonElement>(null);
  const { fields, append, remove } = useFieldArray({ control, name: path });
  const rows = (useWatch({ control, name: path }) ?? []) as PersonRow[];
  const { errors } = useFormState({ control });
  const candidates = useApproverCandidates(setup.workspaceId, setup.subject);
  const options = optionsOf(words, candidates, named);
  const rowOf = (index: number) => {
    const userId = rows[index]?.userId ?? "";
    const name = nameOf(words, userId, candidates, named);
    return {
      selectId: `${id}-${index}`,
      label: fillTemplate(setup.selectName, { n: index + 1, type: typeName }),
      removeLabel: fillTemplate(words.removeFrom, { name, type: typeName }),
      placeholder: words.placeholder,
      options,
      value: userId,
      error: rowErrorText(words, errorAt(errors, path, index), name),
      onChange: (next: string) =>
        setup.setValue(`${path}.${index}.userId`, next, { shouldDirty: true }),
      onRemove: () => {
        remove(index);
        addRef.current?.focus();
      },
    };
  };
  const add = () => {
    append({ userId: "" }, { shouldFocus: false });
    focusLater(`${id}-${fields.length}`);
  };
  return { fields, rowOf, add, addRef };
}
// One J10 approver group in the form (J10 §7): its rows, who may be named, each row's name and error, and focus after add and remove.

"use client";

import { useState } from "react";
import { useFieldArray } from "react-hook-form";

import type { SsoWords } from "../lib/sso-words";
import type { SsoSettings } from "../schemas/sso-schema";
import type { SsoForm } from "./use-sso-form";

export function useSsoMappings(
  api: SsoForm,
  settings: SsoSettings,
  words: SsoWords,
) {
  const { fields, append, remove } = useFieldArray({
    control: api.form.control,
    name: "mappings",
  });
  const [addButton, setAddButton] = useState<HTMLButtonElement | null>(null);
  const [removed, setRemoved] = useState(0);
  const only = settings.workspace_options;
  const add = () => {
    const workspace_id = only.length === 1 ? (only[0]?.id ?? "") : "";
    append({ group: "", role: "", workspace_id });
  };
  const removeAt = (index: number) => {
    remove(index);
    setRemoved((count) => count + 1);
    requestAnimationFrame(() => addButton?.focus());
  };
  return {
    fields,
    add,
    removeAt,
    setAddButton,
    status: removed > 0 ? { key: removed, text: words.mapping.removed } : null,
  };
}

export type SsoMappings = ReturnType<typeof useSsoMappings>;
// J5's mapping rows (J5 §7, §12): a new row focuses its group, a removal says so and returns focus to "Add a mapping".

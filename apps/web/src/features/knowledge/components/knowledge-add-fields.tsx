"use client";

import { useEffect, useRef } from "react";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

import type { KnowledgeAdd } from "../hooks/use-knowledge-add";
import type { KnowledgeWords } from "../lib/knowledge-words";
import {
  KNOWLEDGE_KINDS,
  type KnowledgeKind,
} from "../schemas/knowledge-schema";
import { KnowledgeFileField } from "./knowledge-file-field";

type KnowledgeAddFieldsProps = { words: KnowledgeWords; add: KnowledgeAdd };

export function KnowledgeAddFields({ words, add }: KnowledgeAddFieldsProps) {
  const { form, values, progress } = add;
  const { errors } = form.formState;
  const first = useRef<HTMLInputElement | null>(null);
  useEffect(() => first.current?.focus(), []);
  const text = words.form;
  const title = form.register("title");
  const options = KNOWLEDGE_KINDS.map((value) => ({
    value,
    label: words.kinds[value],
  }));
  const choose = (next: string) => {
    const kind = KNOWLEDGE_KINDS.find((each) => each === next);
    if (!kind) return;
    form.setValue("kind", kind as KnowledgeKind, { shouldDirty: true });
    form.clearErrors("kind");
  };
  const pick = (file: File) => {
    form.setValue("file", file, { shouldDirty: true });
    form.clearErrors("file");
  };
  return (
    <div className="grid gap-4 tablet:grid-cols-2">
      <Field
        label={text.titleLabel}
        help={text.titleHelp}
        error={errors.title?.message}
      >
        {(control) => (
          <Input
            {...control}
            {...title}
            autoComplete="off"
            ref={(node) => {
              first.current = node;
              title.ref(node);
            }}
          />
        )}
      </Field>
      <Field label={text.kindLabel} error={errors.kind?.message}>
        {(control) => (
          <Select
            {...control}
            options={options}
            value={values.kind || undefined}
            placeholder={text.kindPlaceholder}
            onValueChange={choose}
          />
        )}
      </Field>
      <KnowledgeFileField
        words={text}
        file={values.file ?? null}
        error={errors.file?.message}
        progress={progress}
        onFile={pick}
      />
    </div>
  );
}
// D12's three fields (D12 §6): the title, the kind and the file, each with its error linked by aria-describedby.

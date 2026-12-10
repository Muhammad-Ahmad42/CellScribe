"use client";

import { useState } from "react";
import { type UseFormReturn, useForm, useWatch } from "react-hook-form";

import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { useScopedStore } from "@/lib/store";
import { type ToastInput, useToast } from "@/lib/toasts";
import { useUnsaved } from "@/lib/unsaved";

import type { KnowledgeWords } from "../lib/knowledge-words";
import {
  ADD_DEFAULTS,
  type AddValues,
  addResolver,
  toUpload,
} from "../schemas/knowledge-add-schema";
import type { KnowledgeAccepted } from "../schemas/knowledge-schema";
import {
  addDocument,
  createKnowledgeAddStore,
  knowledgeAddKey,
} from "../store/knowledge-write-stores";

type AddConfig = {
  workspaceId: string;
  words: KnowledgeWords;
  onAdded: (accepted: KnowledgeAccepted) => void;
};

type Failure = {
  form: UseFormReturn<AddValues>;
  words: KnowledgeWords;
  show: (input: ToastInput) => string;
  retry: () => void;
};

function failAdd(error: AppError, { form, words, show, retry }: Failure) {
  const { problems, toast } = words;
  const file =
    error.status === 413
      ? problems.fileSize
      : error.status === 415
        ? problems.fileType
        : null;
  if (file) return form.setError("file", { message: file });
  if (error.kind === "rate_limited") {
    const seconds = String(error.retryAfter ?? 0);
    const message = fillTemplate(toast.rateLimited, { seconds });
    return void show({ tone: "alert", message });
  }
  const action = { label: toast.retry, onAct: retry };
  show({ tone: "alert", message: toast.failed, action });
}

export function useKnowledgeAdd({ workspaceId, words, onAdded }: AddConfig) {
  const store = useScopedStore(
    knowledgeAddKey(workspaceId),
    createKnowledgeAddStore,
  );
  const { show } = useToast();
  const [progress, setProgress] = useState<number | null>(null);
  const form = useForm<AddValues>({
    resolver: addResolver(words.problems),
    defaultValues: ADD_DEFAULTS,
    reValidateMode: "onSubmit",
  });
  const values = { ...ADD_DEFAULTS, ...useWatch({ control: form.control }) };
  useUnsaved(Boolean(values.title || values.kind || values.file));
  const run = async (raw: AddValues) => {
    const upload = toUpload(raw);
    if (!upload) return;
    setProgress(0);
    const outcome = await addDocument(store, workspaceId, upload, setProgress);
    setProgress(null);
    const retry = () => void run(raw);
    if (!outcome.ok)
      return failAdd(outcome.error, { form, words, show, retry });
    form.reset(ADD_DEFAULTS);
    const message = fillTemplate(words.toast.added, { title: upload.title });
    show({ tone: "status", message });
    if (outcome.data) onAdded(outcome.data);
  };
  const submit = () => form.handleSubmit(run)();
  const cancel = () => form.reset(ADD_DEFAULTS);
  return { form, values, progress, submit, cancel };
}

export type KnowledgeAdd = ReturnType<typeof useKnowledgeAdd>;
// D12's add form (D12 §7, §8): one keyed upload with its progress, then the toast; or the file's 413 or 415, a 429, a failure.

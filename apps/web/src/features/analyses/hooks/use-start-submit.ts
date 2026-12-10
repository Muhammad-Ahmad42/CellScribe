"use client";

import { type FormEvent, useRef, useState } from "react";
import type { FieldErrors } from "react-hook-form";

import { useFocusWhenIdle } from "@/lib/forms";
import { hrefFor } from "@/lib/navigation";
import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import { runStart, type StartContext } from "../lib/start-flow";
import type { StartWords } from "../lib/start-words";
import {
  START_FIELDS,
  type StartValues,
} from "../schemas/start-analysis-schema";
import {
  createStartAnalysisStore,
  START_ANALYSIS_KEY,
} from "../store/start-analysis-store";
import { focusStartField, type StartForm } from "./use-start-form";

type SubmitOptions = {
  workspaceId: string;
  words: StartWords;
  excluded: readonly number[];
  api: StartForm;
  leaving: string | null;
  setLeaving(href: string): void;
};

function focusFirst(errors: FieldErrors<StartValues>) {
  const first = START_FIELDS.find((name) => errors[name]);
  if (first) focusStartField(first);
}

export function useStartSubmit(options: SubmitOptions) {
  const { workspaceId, api, setLeaving } = options;
  const store = useScopedStore(START_ANALYSIS_KEY, createStartAnalysisStore);
  const { show } = useToast();
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const pressed = useRef(false);
  const context: StartContext = {
    ...options,
    store,
    setBusy: (next) => {
      pressed.current = next;
      setBusy(next);
    },
    setBanner,
    toast: (message, retryAfter) =>
      show({ tone: "alert", message, retryAfter }),
    setError: (field, message) => api.form.setError(field, { message }),
    focus: useFocusWhenIdle(busy, focusStartField),
    leave(href, message) {
      api.draft.drop();
      if (message) show({ tone: "status", message });
      setLeaving(href);
    },
  };
  const upload = () => {
    api.keep();
    const query = { from: "new-analysis" };
    setLeaving(hrefFor("analyses.uploads", { workspaceId }, query));
  };
  const submit = (event: FormEvent<HTMLFormElement>) =>
    api.form.handleSubmit((values) => {
      if (pressed.current) return;
      if (values.data === "files") return upload();
      return runStart(context, values);
    }, focusFirst)(event);
  return { busy: busy || options.leaving !== null, banner, submit };
}
// E2's submit (E2 §7): Run the analysis under one key reused on its retries, or Continue to upload with the draft kept, and leaving.

"use client";

import { type FormEvent, useRef, useState } from "react";

import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import { focusFirstInvalidField, titleId } from "../lib/action-library-ids";
import type { ActionLibraryWords } from "../lib/action-library-words";
import {
  type LibraryActionValues,
  toCreate,
  toUpdate,
} from "../schemas/library-action-form-schema";
import type { LibraryAction } from "../schemas/library-action-schema";
import {
  type ActionLibraryStore,
  addLibraryAction,
  updateLibraryAction,
} from "../store/action-library-store";
import { useLibraryActionFailure } from "./use-library-action-failure";
import type { LibraryActionFormApi } from "./use-library-action-form";

export type SubmitContext = {
  store: ActionLibraryStore;
  workspaceId: string;
  words: ActionLibraryWords;
  action: LibraryAction | null;
  api: LibraryActionFormApi;
  setConflict: (shown: boolean) => void;
  close: (focus?: string | null) => void;
};

function sent(store: ActionLibraryStore, values: LibraryActionValues) {
  const title = values.title.trim();
  return store
    .getState()
    .resource.data?.actions.findLast(
      (each) => each.cause_code === values.cause && each.title === title,
    );
}

function send(context: SubmitContext, values: LibraryActionValues) {
  const { store, workspaceId, action } = context;
  if (!action) return addLibraryAction(store, workspaceId, toCreate(values));
  const body = toUpdate(values, action);
  return updateLibraryAction(store, workspaceId, action, body);
}

function useDone(context: SubmitContext) {
  const { store, words, action, setConflict, close } = context;
  const { show } = useToast();
  return (values: LibraryActionValues) => {
    setConflict(false);
    const title = values.title.trim();
    const toast = action ? words.toasts.saved : words.toasts.added;
    show({ tone: "status", message: fillTemplate(toast, { title }) });
    const row = sent(store, values);
    close(row ? titleId(row.id) : null);
  };
}

export function useLibraryActionSubmit(context: SubmitContext) {
  const { store, words, action, api, setConflict, close } = context;
  const done = useDone(context);
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const place = useLibraryActionFailure({
    store,
    words,
    setConflict,
    onGone: () => close(),
    onFields: (fields) => {
      for (const { name, message } of fields)
        api.form.setError(name, { message });
      focusFirstInvalidField();
    },
  });
  const run = async (values: LibraryActionValues): Promise<void> => {
    if (action && Object.keys(toUpdate(values, action)).length === 0) {
      return close();
    }
    if (running.current) return;
    running.current = true;
    setBusy(true);
    const outcome = await send(context, values);
    running.current = false;
    setBusy(false);
    if (!outcome.ok) {
      const kind = action ? "save" : "add";
      return place(outcome.error, kind, () => void run(values));
    }
    done(values);
  };
  const submit = (event: FormEvent<HTMLFormElement>) =>
    api.form.handleSubmit(run, () => focusFirstInvalidField())(event);
  return { busy, submit };
}
// J13's add and save (J13 §7): one POST or PATCH with If-Match, the toast and focus on the row, or the refusal placed with input kept.

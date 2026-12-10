"use client";

import { useState } from "react";

import { now } from "@/lib/clock";
import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { useFocusWhenIdle } from "@/lib/forms";
import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import {
  causeOf,
  rateLine,
  unknownCellMessage,
} from "../lib/changes-register-errors";
import type { ChangesWords } from "../lib/changes-words";
import {
  type RegisterValues,
  toChangeCreate,
} from "../schemas/changes-register-schema";
import type { ChangeRegistered } from "../schemas/changes-schema";
import {
  createRegisterStore,
  registerChange,
  registerStoreKey,
} from "../store/changes-register-store";
import type { RegisterForm } from "./use-changes-register-form";

export type RegisterSendConfig = {
  workspaceId: string;
  zone: string;
  words: ChangesWords;
  api: RegisterForm;
  onRegistered: (change: ChangeRegistered) => void;
};

const INVALID = '[data-changes-register] [aria-invalid="true"]';

export function focusInvalid(frames = 10) {
  requestAnimationFrame(() => {
    const field = document.querySelector<HTMLElement>(INVALID);
    if (field) field.focus();
    else if (frames > 1) focusInvalid(frames - 1);
  });
}

export function useChangesRegisterSend(config: RegisterSendConfig) {
  const { workspaceId, zone, words, api } = config;
  const store = useScopedStore(
    registerStoreKey(workspaceId),
    createRegisterStore,
  );
  const { show } = useToast();
  const [busy, setBusy] = useState(false);
  const [cause, setCause] = useState<string | null>(null);
  const focusWhenIdle = useFocusWhenIdle<true>(busy, () => focusInvalid());
  const fail = (error: AppError, values: RegisterValues) => {
    const cell = unknownCellMessage(error, values, words);
    if (cell) api.form.setError("cells", { message: cell });
    if (cell) return focusWhenIdle(true);
    if (error.kind !== "rate_limited") return setCause(causeOf(error, words));
    show({ tone: "alert", message: rateLine(error, words) });
  };
  const run = async (values: RegisterValues) => {
    setCause(null);
    setBusy(true);
    const body = toChangeCreate(values, zone, now());
    const outcome = await registerChange(store, workspaceId, body);
    setBusy(false);
    if (!outcome.ok) return fail(outcome.error, values);
    if (outcome.data) succeed(outcome.data);
  };
  const succeed = (change: ChangeRegistered) => {
    api.dropDraft();
    const { summary } = change;
    show({ tone: "status", message: fillTemplate(words.toast, { summary }) });
    config.onRegistered(change);
  };
  const submit = () => api.form.handleSubmit(run, () => focusInvalid())();
  return { busy, cause, submit };
}
// D9's register (D9 §7): one keyed POST reused on its retries, then the toast and D10; or the 422 on Cells, the 429 toast, or the banner.

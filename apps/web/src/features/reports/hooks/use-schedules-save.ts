"use client";

import { useState } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

import type { AppError } from "@/lib/errors";
import { useFocusWhenIdle } from "@/lib/forms";
import { useSessionActions } from "@/lib/session";
import type { WriteOutcome } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import {
  type ItemKind,
  type SaveBanner,
  saveFailureOf,
} from "../lib/schedules-errors";
import type { SchedulesWords } from "../lib/schedules-words";

const INVALID = '[role="dialog"] [aria-invalid="true"]';

function focusInvalid(frames = 10) {
  requestAnimationFrame(() => {
    const field = document.querySelector<HTMLElement>(INVALID);
    if (field) field.focus();
    else if (frames > 1) focusInvalid(frames - 1);
  });
}

type SaveConfig<T extends FieldValues, R> = {
  form: UseFormReturn<T>;
  kind: ItemKind;
  words: SchedulesWords;
  write: (values: T) => Promise<WriteOutcome<R>>;
  onSaved: (data: R | null) => void;
  onGone: () => void;
};

export function useSchedulesSave<T extends FieldValues, R>(
  config: SaveConfig<T, R>,
) {
  const { form, kind, words } = config;
  const { show } = useToast();
  const { refresh } = useSessionActions();
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<SaveBanner | null>(null);
  const focusWhenIdle = useFocusWhenIdle<true>(busy, () => focusInvalid());
  const fail = (error: AppError) => {
    const failure = saveFailureOf(error, kind, words);
    if (failure.kind === "gone") {
      show({ tone: "status", message: failure.message });
      return config.onGone();
    }
    if (failure.kind === "banner") return setBanner(failure.banner);
    if (failure.kind === "toast") {
      if (failure.forbidden) void refresh();
      return void show({ tone: "alert", message: failure.message });
    }
    for (const { field, message } of failure.issues) {
      form.setError(field as Path<T>, { message });
    }
    focusWhenIdle(true);
  };
  const run = async (values: T) => {
    setBanner(null);
    setBusy(true);
    const outcome = await config.write(values);
    setBusy(false);
    if (!outcome.ok) return fail(outcome.error);
    config.onSaved(outcome.data);
  };
  const submit = () => form.handleSubmit(run, () => focusInvalid())();
  return { busy, banner, submit };
}
// J12's save (J12 §7, §8): one keyed write, then the caller's toast and close; or the field messages, a banner, a toast, or the item gone.

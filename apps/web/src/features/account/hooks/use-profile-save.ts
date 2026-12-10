"use client";

import { type FormEvent, useRef, useState } from "react";

import type { AppError } from "@/lib/errors";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import { type ProfileFailure, profileFailureOf } from "../lib/profile-failure";
import type { ProfileWords } from "../lib/profile-words";
import { type ProfileValues, toUpdate } from "../schemas/profile-schema";
import { type ProfileStore, saveProfile } from "../store/profile-store";
import type { useProfileForm } from "./use-profile-form";

type SaveOptions = {
  store: ProfileStore;
  words: ProfileWords;
  api: ReturnType<typeof useProfileForm>;
};

type Banner = { message: string; locked: boolean };

function useBusyFlag() {
  const running = useRef(false);
  const [busy, show] = useState(false);
  const set = (next: boolean) => {
    running.current = next;
    show(next);
  };
  return { busy, isBusy: () => running.current, set };
}

function onField(api: SaveOptions["api"], message: string) {
  api.form.setError("name", { message });
  requestAnimationFrame(() => api.form.setFocus("name"));
}

export function useProfileSave({ store, words, api }: SaveOptions) {
  const { refresh } = useSessionActions();
  const { show } = useToast();
  const busy = useBusyFlag();
  const [banner, setBanner] = useState<Banner | null>(null);
  const place = (failure: ProfileFailure) => {
    const { message } = failure;
    if (failure.to === "field") return onField(api, message);
    if (failure.to === "banner") return setBanner(failure);
    show({ tone: "alert", message, retryAfter: failure.seconds });
  };
  const fail = (error: AppError) => {
    busy.set(false);
    if (error.status === 412) void store.getState().refresh();
    place(profileFailureOf(error, words));
  };
  const run = async (values: ProfileValues) => {
    if (busy.isBusy()) return;
    setBanner((held) => (held?.locked ? held : null));
    busy.set(true);
    const body = toUpdate(values);
    const outcome = await saveProfile(store, body);
    if (!outcome.ok) return fail(outcome.error);
    api.dropDraft();
    api.form.reset({ name: body.display_name });
    await refresh();
    busy.set(false);
    show({ tone: "status", message: words.toasts.saved });
  };
  const submit = (event: FormEvent<HTMLFormElement>) =>
    api.form.handleSubmit(run, () => api.form.setFocus("name"))(event);
  return { busy: busy.busy, banner, submit };
}
// J1's save (J1 §7): one PATCH keyed per click and reused on retry, the session's name refreshed and a toast, or the failure placed.

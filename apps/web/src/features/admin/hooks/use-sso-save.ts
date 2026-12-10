"use client";

import { type FormEvent, useRef, useState } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { useVerifyAgain } from "@/components/feedback/use-verify-again";
import { useToast } from "@/lib/toasts";

import type { SsoWords } from "../lib/sso-words";
import { toSsoUpdate } from "../schemas/sso-form-schema";
import type { SsoValues } from "../schemas/sso-rules";
import { saveSso, type SsoStore } from "../store/sso-store";
import type { SsoForm } from "./use-sso-form";
import { useSsoPlace } from "./use-sso-place";

type Options = {
  store: SsoStore;
  organisationId: string;
  api: SsoForm;
  words: SsoWords;
  access: PartErrorWords;
};

function firstInvalid(form: HTMLFormElement) {
  requestAnimationFrame(() =>
    form.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(),
  );
}

export function useSsoSave(options: Options) {
  const { store, organisationId, api, words } = options;
  const { show } = useToast();
  const verify = useVerifyAgain(api.keepDraft);
  const [banner, setBanner] = useState<string | null>(null);
  const [fresh, setFresh] = useState(false);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const place = useSsoPlace({
    ...options,
    onBanner: setBanner,
    onFresh: () => setFresh(true),
  });
  const run = async (values: SsoValues) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setBanner(null);
    setFresh(false);
    const outcome = await saveSso(store, organisationId, toSsoUpdate(values));
    running.current = false;
    setBusy(false);
    if (!outcome.ok) return place(outcome.error, () => void run(values));
    if (outcome.data) api.settle(outcome.data);
    api.dropDraft();
    show({ tone: "status", message: words.toasts.saved });
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    const form = event.currentTarget;
    return api.form.handleSubmit(run, () => firstInvalid(form))(event);
  };
  return { busy, banner, fresh, verify, submit };
}
// J5's save (J5 §7): the whole form sent with If-Match and a typed secret, a toast, or the refusal placed; typed values are kept.

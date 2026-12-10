"use client";

import { useRef, useState } from "react";

import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import { licenceFailureOf } from "../lib/licence-failure";
import { dayOf } from "../lib/licence-view";
import type { LicenceWords } from "../lib/licence-words";
import type { LicenceRead } from "../schemas/licence-schema";
import { installLicence, type LicenceStore } from "../store/licence-store";
import type { useLicenceChoice } from "./use-licence-choice";

export const LICENCE_DROP_ID = "licence-drop";

type InstallOptions = {
  store: LicenceStore;
  organisationId: string;
  words: LicenceWords;
  zone: string;
  choice: ReturnType<typeof useLicenceChoice>;
  onInstalled: () => void;
};

const focusDrop = () =>
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>(`#${LICENCE_DROP_ID} button`)?.focus(),
  );

function useFeedback(options: InstallOptions, again: () => void) {
  const { words, zone, choice, onInstalled } = options;
  const { show } = useToast();
  const { refresh } = useSessionActions();
  return {
    done(read: LicenceRead | null) {
      const expires = read?.licence?.expires_at;
      const date = expires ? dayOf(expires, zone) : "";
      const message = fillTemplate(words.toasts.installed, { date });
      show({ tone: "status", message });
      choice.clear(false);
      onInstalled();
    },
    failed(error: AppError) {
      if (error.kind === "permission") void refresh();
      const failure = licenceFailureOf(error, words);
      if (failure.to === "line") return choice.refuse(failure.message);
      const retry = { label: words.toasts.retry, onAct: again };
      const action = failure.retry ? retry : undefined;
      const { message, seconds: retryAfter } = failure;
      show({ tone: "alert", message, action, retryAfter });
    },
  };
}

export function useLicenceInstall(options: InstallOptions) {
  const { store, organisationId, words, choice } = options;
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const feedback = useFeedback(options, () => void install());
  async function install(): Promise<void> {
    const { chosen } = choice;
    if (!chosen) {
      choice.refuse(words.rules.nothing);
      focusDrop();
      return;
    }
    if (chosen.problem || running.current) return;
    running.current = true;
    setBusy(true);
    choice.refuse(null);
    const outcome = await installLicence(store, organisationId, chosen.file);
    running.current = false;
    setBusy(false);
    if (outcome.ok) return feedback.done(outcome.data);
    feedback.failed(outcome.error);
  }
  return { busy, install: () => void install() };
}
// J19's install (J19 §7): the multipart POST of the chosen file, a toast and focus on the new licence, or the refusal or a toast.

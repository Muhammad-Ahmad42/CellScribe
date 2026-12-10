"use client";

import type { FieldPath } from "react-hook-form";

import type { PartErrorWords } from "@/components/feedback/access-words";
import type { AppError } from "@/lib/errors";
import { useToast } from "@/lib/toasts";

import { ssoFailureOf } from "../lib/sso-failure";
import type { SsoWords } from "../lib/sso-words";
import type { SsoValues } from "../schemas/sso-rules";
import type { SsoStore } from "../store/sso-store";
import type { SsoForm } from "./use-sso-form";

export type PlaceOptions = {
  store: SsoStore;
  api: SsoForm;
  words: SsoWords;
  access: PartErrorWords;
  onBanner: (message: string) => void;
  onFresh: () => void;
};

const formPath = (path: string) =>
  (path.startsWith("domains") ? "domains" : path) as FieldPath<SsoValues>;

export function useSsoPlace(options: PlaceOptions) {
  const { store, api, words, access, onBanner, onFresh } = options;
  const { show } = useToast();
  return (error: AppError, again: () => void) => {
    const failure = ssoFailureOf(error, words, access);
    if (failure.to === "fresh") return onFresh();
    if (failure.to === "banner") {
      if (failure.refresh) void store.getState().refresh();
      return onBanner(failure.message);
    }
    if (failure.to === "fields") {
      for (const { path, message } of failure.fields) {
        api.form.setError(formPath(path), { message });
      }
      const [first] = failure.fields;
      return first && api.form.setFocus(formPath(first.path));
    }
    const action = failure.retry
      ? { label: words.toasts.retry, onAct: again }
      : undefined;
    const retryAfter = failure.seconds ?? undefined;
    show({ tone: "alert", message: failure.message, action, retryAfter });
  };
}
// Where a refused J5 save shows (J5 §7, §8): the fresh check, a field's message, a banner, or an alert toast with Retry.

"use client";

import { type FormEvent, useRef, useState } from "react";

import type { AppError } from "@/lib/errors";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import {
  type BrandingBanner,
  brandingFailureOf,
  partialBanner,
} from "../lib/branding-failure";
import type { BrandingWords } from "../lib/branding-words";
import type { LogoProblem } from "../lib/logo-checks";
import {
  type BrandingValues,
  toBrandingUpdate,
} from "../schemas/branding-schema";
import {
  type BrandingStore,
  saveBrandingName,
  uploadBrandingLogo,
} from "../store/branding-store";
import type { useBrandingForm } from "./use-branding-form";
import type { ChosenFile, useLogoChoice } from "./use-logo-choice";

export type SaveOptions = {
  store: BrandingStore;
  workspaceId: string;
  words: BrandingWords;
  api: ReturnType<typeof useBrandingForm>;
  logo: ReturnType<typeof useLogoChoice>;
  setBanner: (banner: BrandingBanner | null) => void;
};

function problemOf(line: string, words: BrandingWords): LogoProblem {
  const found = Object.entries(words.rules).find(([, text]) => text === line);
  const key = found?.[0];
  return key === "tooLarge" || key === "tooManyPixels" || key === "tooShort"
    ? key
    : "wrongType";
}

function usePlace(options: SaveOptions) {
  const { store, words, api, logo, setBanner } = options;
  const { refresh } = useSessionActions();
  const { show } = useToast();
  return (error: AppError) => {
    if (error.status === 412) void store.getState().refresh();
    if (error.kind === "permission") void refresh();
    const failure = brandingFailureOf(error, words);
    if (failure.to === "name") {
      api.form.setError("name", { message: failure.message });
      return requestAnimationFrame(() => api.form.setFocus("name"));
    }
    if (failure.to === "logo") {
      return logo.refuse(problemOf(failure.message, words), failure.message);
    }
    if (failure.to === "banner") return setBanner(failure.banner);
    show({
      tone: "alert",
      message: failure.message,
      retryAfter: failure.seconds,
    });
  };
}

const toLogo = ({ file, size }: ChosenFile) => ({
  file,
  width: size?.width ?? 0,
  height: size?.height ?? 0,
});

function useBusy() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const set = (next: boolean) => {
    running.current = next;
    setBusy(next);
  };
  return { busy, start: () => !running.current && (set(true), true), set };
}

export function useBrandingSave(options: SaveOptions) {
  const { store, workspaceId, words, api, logo, setBanner } = options;
  const { show } = useToast();
  const place = usePlace(options);
  const flag = useBusy();
  const finish = () => flag.set(false);
  const run = async (values: BrandingValues) => {
    if (!flag.start()) return;
    setBanner(null);
    const sent = logo.ready;
    if (sent) {
      const logoBody = toLogo(sent);
      const outcome = await uploadBrandingLogo(store, workspaceId, logoBody);
      if (!outcome.ok) return (finish(), place(outcome.error));
      logo.clear(false);
    }
    if (api.nameChanged) {
      const body = toBrandingUpdate(values);
      const outcome = await saveBrandingName(store, workspaceId, body);
      if (!outcome.ok) {
        finish();
        return sent ? setBanner(partialBanner(words)) : place(outcome.error);
      }
      api.form.reset({ name: body.display_name });
    }
    api.dropDraft();
    finish();
    show({ tone: "status", message: words.toasts.saved });
  };
  const submit = (event: FormEvent<HTMLFormElement>) =>
    api.form.handleSubmit(run, () => api.form.setFocus("name"))(event);
  return { busy: flag.busy, submit };
}
// J20's save (J20 §7): the logo's POST first, then the name's PATCH with the version it returns, a toast, or the failure placed.

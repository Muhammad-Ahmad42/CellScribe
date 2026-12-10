"use client";

import { useState } from "react";

import { useToast } from "@/lib/toasts";

import {
  type BrandingBanner,
  brandingFailureOf,
} from "../lib/branding-failure";
import type { BrandingWords } from "../lib/branding-words";
import {
  type BrandingStore,
  removeBrandingLogo,
} from "../store/branding-store";

export const BRANDING_DROP_ID = "branding-logo-drop";

type RemoveOptions = {
  store: BrandingStore;
  workspaceId: string;
  words: BrandingWords;
  setBanner: (banner: BrandingBanner | null) => void;
};

const focusChoose = () =>
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>(`#${BRANDING_DROP_ID} button`)?.focus(),
  );

export function useLogoRemove(options: RemoveOptions) {
  const { store, workspaceId, words, setBanner } = options;
  const { show } = useToast();
  const [busy, setBusy] = useState(false);
  const remove = async (): Promise<void> => {
    setBusy(true);
    const outcome = await removeBrandingLogo(store, workspaceId);
    setBusy(false);
    if (outcome.ok) {
      show({ tone: "status", message: words.toasts.removed });
      focusChoose();
      return;
    }
    const failure = brandingFailureOf(outcome.error, words);
    if (outcome.error.kind === "conflict" && failure.to === "banner") {
      void store.getState().refresh();
      return setBanner(failure.banner);
    }
    const retry = { label: words.toasts.retry, onAct: () => void remove() };
    show({ tone: "alert", message: words.toasts.removeFailed, action: retry });
  };
  return { busy, remove: () => void remove() };
}
// "Remove the logo" after O13 (J20 §7, §9): the DELETE with If-Match, a toast and focus on "Choose a file", or the conflict or Retry.

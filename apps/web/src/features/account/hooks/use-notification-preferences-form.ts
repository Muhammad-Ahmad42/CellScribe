"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { useToast } from "@/lib/toasts";
import { useUnsaved } from "@/lib/unsaved";

import {
  type SaveBanner,
  saveFailureOf,
} from "../lib/notification-preferences-failure";
import type { PreferencesWords } from "../lib/notification-preferences-words";
import {
  type NotificationPreferences,
  type PreferenceValues,
  toUpdate,
  valuesOf,
} from "../schemas/notification-preferences-schema";
import {
  type PreferencesStore,
  savePreferences,
} from "../store/notification-preferences-store";

type FormConfig = {
  workspaceId: string;
  data: NotificationPreferences | null;
  store: PreferencesStore;
  words: PreferencesWords;
};

const EMPTY: PreferenceValues = { email: {} };

type Shown = { workspaceId: string; banner: SaveBanner | null };

export function useNotificationPreferencesForm(config: FormConfig) {
  const { workspaceId, data, store, words } = config;
  const baseline = useMemo(() => (data ? valuesOf(data) : EMPTY), [data]);
  const form = useForm<PreferenceValues>({ defaultValues: baseline });
  const watched = useWatch({ control: form.control, name: "email" });
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<Shown>({ workspaceId, banner: null });
  const banner = shown.workspaceId === workspaceId ? shown.banner : null;
  const setBanner = (next: SaveBanner | null) =>
    setShown({ workspaceId, banner: next });
  const { show } = useToast();
  useEffect(() => form.reset(baseline), [form, baseline]);
  const values = { email: { ...baseline.email, ...watched } };
  const dirty = JSON.stringify(values) !== JSON.stringify(baseline);
  useUnsaved(dirty);
  const toggle = (kind: string, on: boolean) =>
    form.setValue(`email.${kind}`, on, { shouldDirty: true });
  const save = async () => {
    if (!data || busy) return;
    setBanner(null);
    setBusy(true);
    const outcome = await savePreferences(
      store,
      workspaceId,
      toUpdate(data, values),
    );
    setBusy(false);
    if (outcome.ok) return void show({ tone: "status", message: words.saved });
    const failure = saveFailureOf(outcome.error, words);
    if (failure.form === "toast") show(failure.toast);
    else setBanner(failure.banner);
  };
  return { values, dirty, busy, banner, toggle, save };
}
// J2's form in React Hook Form (J2 §7): the stored choices as its start, the guard while it differs, and one keyed save.

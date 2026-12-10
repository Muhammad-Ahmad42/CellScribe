"use client";

import { useRef, useState } from "react";

import type { AppError } from "@/lib/errors";
import { useSessionActions } from "@/lib/session";
import type { WriteOutcome } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import {
  type SettingsBanner,
  settingsFailureOf,
} from "../lib/settings-failure";

type Refreshable = { getState(): { refresh(): Promise<void> } };

export interface SaveRun<T> {
  call: () => Promise<WriteOutcome<T>>;
  onFields: (error: AppError) => void;
  onSaved: (data: T | null) => void;
  saved: string;
}

function useBusy() {
  const running = useRef(false);
  const [busy, show] = useState(false);
  const set = (next: boolean) => {
    running.current = next;
    show(next);
  };
  return { busy, isBusy: () => running.current, set };
}

export function useSettingsSave(
  words: AgentSettingsWords["form"],
  store: Refreshable,
) {
  const { refresh } = useSessionActions();
  const { show } = useToast();
  const busy = useBusy();
  const [banner, setBanner] = useState<SettingsBanner | null>(null);
  const fail = <T>(error: AppError, run: SaveRun<T>) => {
    const failure = settingsFailureOf(error, words);
    if (error.status === 412) void store.getState().refresh();
    if (failure.to === "banner") return setBanner(failure.banner);
    if (failure.to === "fields") return run.onFields(error);
    show({
      tone: "alert",
      message: failure.message,
      retryAfter: failure.seconds,
    });
    if (failure.denied) void refresh();
  };
  const save = async <T>(run: SaveRun<T>) => {
    if (busy.isBusy()) return;
    busy.set(true);
    const outcome = await run.call();
    busy.set(false);
    if (!outcome.ok) return fail(outcome.error, run);
    setBanner(null);
    run.onSaved(outcome.data);
    show({ tone: "status", message: run.saved });
  };
  return { busy: busy.busy, banner, save, clear: () => setBanner(null) };
}
// One J10 form's save (J10 §7, §8): one request per click while busy, the toast on success, or the failure in its banner, toast or fields.

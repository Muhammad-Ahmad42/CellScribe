"use client";

import { useState } from "react";

import { fillTemplate } from "@/lib/format";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import { hasIssues } from "../lib/column-map-rules";
import {
  bannerOf,
  hasChanges,
  rowErrorsOf,
  runSave,
  type SaveBanner,
  type SavePlan,
  type SaveResult,
  type SaveStores,
} from "../lib/column-map-save-flow";
import type { FileFormatsWords } from "../lib/file-formats-words";
import type { ColumnMapForm } from "./use-column-map-form";

const FIRST_INVALID = '[data-mapping] [aria-invalid="true"]';

function focusFirstInvalid() {
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>(FIRST_INVALID)?.focus(),
  );
}

type SaveConfig = {
  form: ColumnMapForm;
  plan: Omit<SavePlan, "keys" | "formulas">;
  stores: SaveStores;
  words: FileFormatsWords;
  onSaved: () => void;
};

function useOutcome(words: FileFormatsWords, stores: SaveStores) {
  const { show } = useToast();
  const session = useSessionActions();
  return (result: SaveResult, banner: SaveBanner | null) => {
    const error = result.failure;
    if (!error) {
      const version = result.savedVersion;
      const message =
        version === null
          ? words.save.saved
          : fillTemplate(words.save.savedMap, { version });
      return show({ tone: "status", message });
    }
    if (error.kind === "rate_limited") {
      const seconds = String(error.retryAfter ?? 30);
      const message = fillTemplate(words.save.rateLimited, { seconds });
      const retryAfter = error.retryAfter ?? undefined;
      show({ tone: "alert", message, retryAfter });
    }
    if (banner?.kind === "forbidden") void session.refresh();
    if (banner?.kind === "conflict") void stores.mapStore.getState().refresh();
  };
}

export function useColumnMapSave(config: SaveConfig) {
  const { form, plan, stores, words, onSaved } = config;
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<SaveBanner | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});
  const report = useOutcome(words, stores);
  const { values, baseline } = form;
  const mapChanged =
    JSON.stringify(values.columns) !== JSON.stringify(baseline.columns);
  const keys = mapChanged ? values.columns : null;
  const full: SavePlan = { ...plan, keys, formulas: values.formulas };
  const save = async () => {
    if (busy) return;
    form.attempt();
    setRowErrors({});
    if (hasIssues(form.issues)) return focusFirstInvalid();
    setBusy(true);
    setBanner(null);
    const result = await runSave(full, stores, words.save.partMap);
    const next = bannerOf(result);
    const rows = rowErrorsOf(result.failure);
    setBusy(false);
    setBanner(next);
    setRowErrors(rows);
    report(result, next);
    if (Object.keys(rows).length > 0) focusFirstInvalid();
    if (!result.failure) onSaved();
  };
  const canSave = hasChanges(full);
  return { busy, banner, rowErrors, canSave, save };
}
// J8's Save changes (J8 §7): the rules first, then each part's PATCH, its toast or banner, 422 on the rows, the input always kept.

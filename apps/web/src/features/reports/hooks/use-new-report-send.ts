"use client";

import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";

import { useFocusWhenIdle } from "@/lib/forms";
import { useSessionActions } from "@/lib/session";
import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import {
  type CreateBanner,
  bannerOf,
  refusedIssues,
} from "../lib/new-report-errors";
import { announceCreated } from "../lib/new-report-toast";
import type { NewReportWords } from "../lib/new-report-words";
import { type NewReportValues, toRequest } from "../schemas/new-report-schema";
import type { ReportCreated } from "../schemas/report-created-schema";
import {
  createCreateStore,
  createReport,
  createStoreKey,
} from "../store/new-report-store";
import { useRateWait } from "./use-rate-wait";

export type NewReportSendConfig = {
  workspaceId: string;
  form: UseFormReturn<NewReportValues>;
  words: NewReportWords;
  zone: string;
  dropDraft: () => void;
  onCreated: (created: ReportCreated) => void;
  onOpenReport: (reportId: string) => void;
};

const INVALID = '[role="dialog"] [aria-invalid="true"]';

function focusInvalid(frames = 10) {
  requestAnimationFrame(() => {
    const field = document.querySelector<HTMLElement>(INVALID);
    if (field) field.focus();
    else if (frames > 1) focusInvalid(frames - 1);
  });
}

export function useNewReportSend(config: NewReportSendConfig) {
  const { workspaceId, form, words, zone } = config;
  const store = useScopedStore(createStoreKey(workspaceId), createCreateStore);
  const { refresh } = useSessionActions();
  const { show } = useToast();
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<{
    banner: CreateBanner | null;
    wait: number;
  }>({ banner: null, wait: 0 });
  const waiting = useRateWait(shown.banner, shown.wait);
  const focusWhenIdle = useFocusWhenIdle<true>(busy, () => focusInvalid());
  const succeed = (created: ReportCreated) => {
    config.dropDraft();
    announceCreated(show, created, words, zone, config.onOpenReport);
    config.onCreated(created);
  };
  const fail = (error: Parameters<typeof refusedIssues>[0]) => {
    const issues = refusedIssues(error, words);
    for (const { path, message } of issues) {
      form.setError(path[0] as keyof NewReportValues, { message });
    }
    if (issues.length) return focusWhenIdle(true);
    const banner = bannerOf(error, words);
    setShown({ banner, wait: error.retryAfter ?? 0 });
    if (banner.stop === "forbidden") void refresh();
  };
  const run = async (values: NewReportValues) => {
    setShown({ banner: null, wait: 0 });
    setBusy(true);
    const outcome = await createReport(store, workspaceId, toRequest(values));
    setBusy(false);
    if (!outcome.ok) return fail(outcome.error);
    if (outcome.data) succeed(outcome.data);
  };
  const submit = () => form.handleSubmit(run, () => focusInvalid())();
  return { busy, banner: shown.banner, waiting, submit };
}
// O10's create (O10 §7): one keyed request, then the toast, the draft dropped and the close; or the 422 on its fields, or a banner.

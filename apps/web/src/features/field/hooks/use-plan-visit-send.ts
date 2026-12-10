"use client";

import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";

import type { AppError } from "@/lib/errors";
import { fillTemplate, formatShortDay } from "@/lib/format";
import { useFocusWhenIdle } from "@/lib/forms";
import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import { focusFirstInvalid } from "../lib/visits-focus";
import type { VisitsFormWords } from "../lib/visits-form-words";
import { type FormIssue, bannerOf, refusedIssues } from "../lib/visits-refused";
import { toRequest, type VisitFormValues } from "../schemas/visits-form-schema";
import type { Visit } from "../schemas/visits-schema";
import {
  createPlanStore,
  planStoreKey,
  planVisit,
} from "../store/visits-choices-store";

export type PlanSendConfig = {
  workspaceId: string;
  form: UseFormReturn<VisitFormValues>;
  words: VisitsFormWords;
  zone: string;
  pointIds: readonly string[];
  people: readonly { id: string; name: string }[];
  dropDraft: () => void;
  onPlanned: (visit: Visit) => void;
};

function plannedMessage(visit: Visit, words: VisitsFormWords) {
  const values = {
    code: visit.site.code,
    day: formatShortDay(visit.day),
    name: visit.assignee?.name ?? "",
  };
  const template = visit.assignee
    ? words.toasts.plannedFor
    : words.toasts.planned;
  return fillTemplate(template, values);
}

export function usePlanVisitSend(config: PlanSendConfig) {
  const { workspaceId, form, words, zone } = config;
  const store = useScopedStore(planStoreKey(workspaceId), createPlanStore);
  const { show } = useToast();
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const focusWhenIdle = useFocusWhenIdle<true>(busy, focusFirstInvalid);
  const fail = (error: AppError, values: VisitFormValues) => {
    const issues: FormIssue[] = refusedIssues(error, values, config);
    for (const { field, message } of issues) form.setError(field, { message });
    if (issues.length) return focusWhenIdle(true);
    const shown = bannerOf(error, words);
    if (shown.toast) return show({ tone: "alert", message: shown.message });
    setBanner(shown.message);
  };
  const run = async (values: VisitFormValues) => {
    setBanner(null);
    setBusy(true);
    const body = toRequest(values, zone, config.pointIds);
    const outcome = await planVisit(store, workspaceId, body);
    setBusy(false);
    if (!outcome.ok) return fail(outcome.error, values);
    if (!outcome.data) return;
    config.dropDraft();
    show({ tone: "status", message: plannedMessage(outcome.data, words) });
    config.onPlanned(outcome.data);
  };
  const submit = () => form.handleSubmit(run, focusFirstInvalid)();
  return { busy, banner, submit };
}
// K13's plan (K13 §7): one keyed request, then its toast and the draft dropped; or the 422 on its fields, a toast on 429, or a banner.

"use client";

import { useState } from "react";

import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import { momentOf } from "../lib/schedules-text";
import type { SchedulesWords } from "../lib/schedules-words";
import type { AlertRule, Schedule } from "../schemas/schedules-schema";
import type { AlertRulesStore, SchedulesStore } from "../store/schedules-store";
import { pauseRule, pauseSchedule } from "../store/schedules-writes";

type Context = {
  workspaceId: string;
  words: SchedulesWords;
  zone: string;
  now: number;
  scheduleStore: SchedulesStore;
  ruleStore: AlertRulesStore;
};

type Target =
  { kind: "schedule"; item: Schedule } | { kind: "rule"; item: AlertRule };

function failedText(target: Target, paused: boolean, words: SchedulesWords) {
  const text = target.kind === "rule" ? words.rules : words.schedules;
  return paused ? text.pauseFailed : text.resumeFailed;
}

function failMessage(
  error: AppError,
  target: Target,
  paused: boolean,
  words: SchedulesWords,
) {
  if (error.kind === "permission") return words.forbidden;
  if (error.kind !== "rate_limited") return failedText(target, paused, words);
  return fillTemplate(words.rateLimited, { seconds: error.retryAfter ?? 30 });
}

function doneText(target: Target, paused: boolean, context: Context): string {
  const { words, zone, now } = context;
  if (target.kind === "rule") {
    const { group, kpi } = target.item;
    const template = paused ? words.rules.paused : words.rules.resumed;
    return fillTemplate(template, { group: group.name, kpi: kpi.name });
  }
  const { name, next_due_at: next } = target.item;
  if (paused || !next) return fillTemplate(words.schedules.paused, { name });
  const { date, time } = momentOf(next, zone, now, words);
  return fillTemplate(words.schedules.resumed, { name, date, time });
}

export function useSchedulesPause(context: Context) {
  const { workspaceId, words } = context;
  const { show } = useToast();
  const { refresh } = useSessionActions();
  const [busy, setBusy] = useState<string | null>(null);
  const fail = (error: AppError, target: Target, paused: boolean) => {
    const store =
      target.kind === "rule" ? context.ruleStore : context.scheduleStore;
    if (error.status === 404 || error.status === 412) {
      void store.getState().refresh();
    }
    if (error.status === 404) {
      const text = target.kind === "rule" ? words.rules : words.schedules;
      return void show({ tone: "status", message: text.notFound });
    }
    if (error.kind === "permission") void refresh();
    const message = failMessage(error, target, paused, words);
    const retry = { label: words.retry, onAct: () => void run(target, paused) };
    const own = error.status === 412 || error.kind === "permission";
    show({ tone: "alert", message, ...(own ? {} : { action: retry }) });
  };
  const write = (target: Target, paused: boolean) =>
    target.kind === "rule"
      ? pauseRule(context.ruleStore, workspaceId, target.item, paused)
      : pauseSchedule(context.scheduleStore, workspaceId, target.item, paused);
  const run = async (target: Target, paused: boolean): Promise<void> => {
    setBusy(target.item.id);
    const outcome = await write(target, paused);
    setBusy(null);
    if (!outcome.ok) return fail(outcome.error, target, paused);
    const data = outcome.data?.data as { id: string }[] | undefined;
    const next = data?.find(({ id }) => id === target.item.id);
    const after = (next ? { ...target, item: next } : target) as Target;
    const message = doneText(after, paused, context);
    const undo = { label: words.undo, onAct: () => void run(after, false) };
    show({ tone: "status", message, ...(paused ? { action: undo } : {}) });
  };
  return { busy, run };
}
// J12's pause and resume (J12 §7): with If-Match, a toast with Undo after a pause, and an alert toast with Retry when it fails.

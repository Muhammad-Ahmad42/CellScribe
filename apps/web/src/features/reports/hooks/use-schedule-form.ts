"use client";

import { useState } from "react";
import { type PathValue, useForm, useWatch } from "react-hook-form";

import { useUnsaved } from "@/lib/unsaved";

import { checkSchedule, resolverOf } from "../lib/schedules-checks";
import type { SchedulesWords } from "../lib/schedules-words";
import {
  changedFields,
  scheduleDefaults,
  scheduleRequest,
  type ScheduleValues,
  scheduleValuesOf,
} from "../schemas/schedules-form-schema";
import type { Schedule } from "../schemas/schedules-schema";

export type ScheduleKey = keyof ScheduleValues;

export const fallbackNameOf = (
  cadence: Schedule["cadence"],
  words: SchedulesWords,
) =>
  ({
    daily: words.schedules.nameDaily,
    weekly: words.schedules.nameWeekly,
    monthly: words.schedules.nameMonthly,
  })[cadence];

export function useScheduleForm(held: Schedule | null, words: SchedulesWords) {
  const [initial] = useState(() =>
    held ? scheduleValuesOf(held) : scheduleDefaults(),
  );
  const form = useForm<ScheduleValues>({
    resolver: resolverOf((values: ScheduleValues) =>
      checkSchedule(values, words),
    ),
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const watched = useWatch({ control: form.control });
  const values = { ...initial, ...watched } as ScheduleValues;
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);
  useUnsaved(dirty);
  const set = <K extends ScheduleKey>(field: K, value: ScheduleValues[K]) => {
    form.setValue(field, value as PathValue<ScheduleValues, K>, {
      shouldDirty: true,
    });
    form.clearErrors(field);
  };
  const bodyOf = (next: ScheduleValues) => {
    const body = scheduleRequest(next, fallbackNameOf(next.cadence, words));
    if (!held) return body;
    return changedFields(scheduleRequest(initial, held.name), body);
  };
  const fallbackName = fallbackNameOf(values.cadence, words);
  return { form, values, set, dirty, fallbackName, bodyOf };
}
// J12's schedule form in React Hook Form (J12 §6): the held schedule or the defaults, the guard while it differs, and the body it sends.

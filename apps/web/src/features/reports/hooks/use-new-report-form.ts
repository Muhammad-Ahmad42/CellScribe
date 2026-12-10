"use client";

import { useMemo, useState } from "react";
import { type PathValue, useForm, useWatch } from "react-hook-form";

import { shiftDay, zonedDay } from "@/lib/format";
import { useDraft } from "@/lib/drafts";
import { useZoneClock } from "@/lib/reads";
import { useUnsaved } from "@/lib/unsaved";

import { newReportResolver } from "../lib/new-report-resolver";
import type { NewReportWords } from "../lib/new-report-words";
import {
  defaultValues,
  type NewReportValues,
  newReportValuesSchema,
} from "../schemas/new-report-schema";
import { useNewReportDraft } from "./use-new-report-draft";

export const DRAFT_FORM = "reports.new-report";

export type FieldKey = keyof NewReportValues;

export function useNewReportForm(workspaceId: string, words: NewReportWords) {
  const { zone, now } = useZoneClock(workspaceId);
  const yesterday = shiftDay(zonedDay(now, zone), -1);
  const draft = useDraft(DRAFT_FORM, newReportValuesSchema);
  const baseline = useMemo(() => defaultValues(yesterday), [yesterday]);
  const [initial] = useState(() => draft.saved ?? baseline);
  const [restored, setRestored] = useState(() => draft.saved !== null);
  const form = useForm<NewReportValues>({
    resolver: newReportResolver({ words, yesterday }),
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const watched = useWatch({ control: form.control });
  const values = { ...initial, ...watched } as NewReportValues;
  const text = JSON.stringify(values);
  const dirty = text !== JSON.stringify(baseline);
  useUnsaved(dirty);
  useNewReportDraft(draft, dirty, text);
  const set = <K extends FieldKey>(field: K, value: NewReportValues[K]) => {
    form.setValue(field, value as PathValue<NewReportValues, K>, {
      shouldDirty: true,
    });
    form.clearErrors(field);
  };
  const startAgain = () => {
    form.reset(baseline);
    draft.drop();
    setRestored(false);
  };
  return { form, values, set, restored, startAgain, zone, yesterday, draft };
}
// O10's form in React Hook Form (O10 §5): its draft restored on open (P35), the guard held while it differs, and Start again.

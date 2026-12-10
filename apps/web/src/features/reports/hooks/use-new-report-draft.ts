"use client";

import { useEffect, useRef } from "react";

import type { useDraft } from "@/lib/drafts";

import type { NewReportValues } from "../schemas/new-report-schema";

type Draft = ReturnType<typeof useDraft<NewReportValues>>;

export function useNewReportDraft(draft: Draft, dirty: boolean, text: string) {
  const held = useRef(draft);
  useEffect(() => {
    held.current = draft;
  });
  useEffect(() => {
    if (dirty) held.current.keep(JSON.parse(text) as NewReportValues);
    else held.current.drop();
  }, [dirty, text]);
}
// O10's draft (P35): what the person typed is kept on each change while it differs from the defaults, and dropped when it does not.

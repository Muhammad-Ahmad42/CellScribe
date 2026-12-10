"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { fillWords } from "@/components/feedback/access-words";
import { type ArrivalNotice, arrivalNoticeOf } from "@/lib/navigation";
import { useToast } from "@/lib/toasts";

export type ArrivalWords = Record<ArrivalNotice, string>;

export function useArrivalNotice(
  words: ArrivalWords,
  ready: boolean,
  workspace: string | null,
) {
  const notice = arrivalNoticeOf(useSearchParams().get("notice"));
  const { show } = useToast();
  const shown = useRef(false);
  useEffect(() => {
    if (!notice || !ready || shown.current) return;
    shown.current = true;
    const message = fillWords(words[notice], { workspace: workspace ?? "" });
    show({ tone: "status", message });
  }, [notice, ready, workspace, words, show]);
}
// The one toast a person arrives with from A2 or A5 (A2 §8, A5 §8), shown once the start page is known.

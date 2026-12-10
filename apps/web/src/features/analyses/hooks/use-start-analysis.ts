"use client";

import {
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  useQueryStates,
} from "nuqs";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { hrefFor } from "@/lib/navigation";
import { useConfirmLeave } from "@/lib/unsaved";

import type { StartWords } from "../lib/start-words";
import type { StartValues } from "../schemas/start-analysis-schema";
import { cleanExclude } from "../lib/clean-exclude";
import { useStartForm } from "./use-start-form";
import { useStartSubmit } from "./use-start-submit";

const QUERY = {
  first_day: parseAsString,
  last_day: parseAsString,
  exclude: parseAsArrayOf(parseAsInteger),
  run: parseAsString,
};

export function useStartQuery() {
  const [raw, setQuery] = useQueryStates(QUERY, { history: "replace" });
  const query = { ...raw, exclude: raw.exclude && cleanExclude(raw.exclude) };
  return { query, dropExclude: () => void setQuery({ exclude: null }) };
}

type StartOptions = {
  workspaceId: string;
  words: StartWords;
  baseline: StartValues;
  excluded: readonly number[];
};

export function useStartAnalysis(options: StartOptions) {
  const { workspaceId, baseline } = options;
  const [leaving, setLeaving] = useState<string | null>(null);
  const api = useStartForm(baseline, leaving !== null);
  const submit = useStartSubmit({ ...options, api, leaving, setLeaving });
  const router = useRouter();
  const confirmLeave = useConfirmLeave();
  useEffect(() => {
    if (leaving) router.push(leaving);
  }, [leaving, router]);
  const cancel = async () => {
    if (!(await confirmLeave("leave"))) return;
    api.draft.drop();
    setLeaving(hrefFor("analyses.list", { workspaceId }));
  };
  return { api, ...submit, cancel };
}
// E2's controls (E2 §5, §7): the address's starting values, the form, its submit, and Cancel after the guard's question.

"use client";

import { useEffect, useEffectEvent, useState } from "react";

import { displayName, fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import type { DataSourcesWords } from "../lib/data-sources-words";
import type { Source, SourcePage } from "../schemas/data-sources-schema";
import { testDataSource } from "../store/data-sources-store";
import { useDataSourcesFailure } from "./use-data-sources-failure";
import type { WritesContext } from "./use-data-sources-writes";

type TestContext = WritesContext & { page: SourcePage | null };

function useTestOutcomes(
  started: Set<string>,
  page: SourcePage | null,
  words: DataSourcesWords,
  announce: (message: string) => void,
) {
  const { show } = useToast();
  const settle = useEffectEvent((sources: readonly Source[]) => {
    for (const source of sources) {
      const state = source.last_test?.state;
      if (!started.has(source.id) || !state || state === "running") continue;
      started.delete(source.id);
      if (state !== "passed") {
        announce(words.test.announceProblems);
        continue;
      }
      announce(words.test.announcePassed);
      const name = displayName(source.name);
      const message = fillTemplate(words.test.passedToast, { source: name });
      show({ tone: "status", message });
    }
  });
  useEffect(() => {
    if (page) settle(page.data);
  }, [page]);
}

export function useDataSourcesTest(context: TestContext) {
  const { workspaceId, store, words, announce, page, onConflict } = context;
  const [started] = useState(() => new Set<string>());
  const fail = useDataSourcesFailure({ words, onConflict });
  useTestOutcomes(started, page, words, announce);
  const test = async (source: Source): Promise<void> => {
    const outcome = await testDataSource(store, workspaceId, source);
    if (!outcome.ok) {
      const retry = () => void test(source);
      return fail(outcome.error, words.test.startFailed, retry);
    }
    started.add(source.id);
    const name = displayName(source.name);
    announce(fillTemplate(words.test.announceStart, { source: name }));
  };
  return test;
}
// J7's Test (J7 §7): one POST with its key, "Testing {source}." said, then the result from the live reads, its toast when it passed.

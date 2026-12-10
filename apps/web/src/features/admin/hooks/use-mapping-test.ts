"use client";

import { useEffect } from "react";

import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import type { FileFormatsWords } from "../lib/file-formats-words";
import type { ColumnMapUpdate, SourceTest } from "../schemas/column-map-schema";
import type { MappingTestStore } from "../store/column-map-test-store";
import { useMappingTestState } from "./use-column-map";

function testingLine(test: SourceTest | null, words: FileFormatsWords) {
  if (!test?.step) return null;
  const step = words.test[test.step];
  return fillTemplate(words.test.testing, { file: test.file_name, step });
}

export function useMappingTest(
  store: MappingTestStore,
  words: FileFormatsWords,
) {
  const state = useMappingTestState(store);
  const { show } = useToast();
  useEffect(() => () => store.getState().clear(), [store]);
  const start = async (body: ColumnMapUpdate) => {
    const error = await store.getState().start(body);
    if (!error) return;
    if (error.status === 409) {
      return void show({ tone: "status", message: words.test.running });
    }
    const action = { label: words.test.retry, onAct: () => void start(body) };
    show({ tone: "alert", message: words.test.startFailed, action });
  };
  const showMore = async () => {
    const error = await store.getState().showMore();
    if (!error) return;
    const action = { label: words.test.retry, onAct: () => void showMore() };
    show({ tone: "alert", message: words.rejects.moreFailed, action });
  };
  const testing = testingLine(state.test, words);
  const clear = () => store.getState().clear();
  return { ...state, testing, start, showMore, clear };
}
// J8's Test on the last file (J8 §7): the draft sent, each step named, a 409 or a failed start as its toast, and more rejected rows.

"use client";

import { ActionButton } from "@/components/ui/action-button";

import {
  actionLook,
  type SourceHandlers,
  testRunning,
} from "../lib/data-sources-actions";
import type { DataSourcesWords } from "../lib/data-sources-words";
import type { Source } from "../schemas/data-sources-schema";

type TestButtonProps = {
  source: Source;
  words: DataSourcesWords;
  onTest: SourceHandlers["test"];
};

export function DataSourcesTestButton({
  source,
  words,
  onTest,
}: TestButtonProps) {
  const look = actionLook(source, "test", words);
  const running = testRunning(source);
  return (
    <ActionButton
      size="sm"
      allowed={look.allowed && !running}
      reason={look.reason}
      loading={running}
      onClick={() => void onTest(source)}
    >
      {words.test.action}
    </ActionButton>
  );
}
// A source's "Test" (J7 §7): a secondary small button, disabled with its reason without a file or the role, busy while a test runs.

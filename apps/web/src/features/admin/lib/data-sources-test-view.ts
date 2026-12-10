import { fillTemplate } from "@/lib/format";

import type { SourceTest } from "../schemas/data-sources-schema";
import { dayTime } from "./data-sources-view";
import type { DataSourcesWords } from "./data-sources-words";

export type TestTone = "neutral" | "warning" | "critical";

export interface TestView {
  text: string;
  tone: TestTone;
  mapping: boolean;
}

function problemsText(test: SourceTest, words: DataSourcesWords): string {
  const found = test.columns_found ?? 0;
  const mapped = test.columns_mapped ?? 0;
  if (found > mapped) {
    return fillTemplate(words.test.problemsColumns, { count: found - mapped });
  }
  return fillTemplate(words.test.problemsRows, {
    count: test.rows_rejected ?? 0,
  });
}

export function testView(
  test: SourceTest | null,
  zone: string,
  words: DataSourcesWords,
): TestView {
  if (!test)
    return { text: words.rows.notTested, tone: "neutral", mapping: false };
  if (test.state === "running") {
    const step = words.steps[test.step ?? "checking_file"];
    const text = fillTemplate(words.test.running, { step });
    return { text, tone: "neutral", mapping: false };
  }
  if (test.state === "problems") {
    return { text: problemsText(test, words), tone: "warning", mapping: true };
  }
  if (test.state === "failed") {
    const reason = test.reason?.text ?? words.rows.dash;
    const text = fillTemplate(words.test.failed, { reason });
    return { text, tone: "critical", mapping: true };
  }
  const text = fillTemplate(words.test.passed, {
    date: dayTime(test.finished_at ?? test.started_at, zone),
    mapped: test.columns_mapped ?? 0,
    found: test.columns_found ?? 0,
  });
  return { text, tone: "neutral", mapping: false };
}
// J7's "Last test" row (J7 §8): passed with its columns, problems or failed with the mapping link, the running step, or not tested.

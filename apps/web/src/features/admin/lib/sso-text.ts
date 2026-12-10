import {
  formatClock,
  formatInstantDayWithYear,
  fillTemplate,
} from "@/lib/format";

import type { SsoProblem } from "../schemas/sso-rules";
import type { SsoTest } from "../schemas/sso-schema";
import type { SsoWords } from "./sso-words";

export function problemText(
  message: string | undefined,
  words: SsoWords,
): string | undefined {
  if (!message) return undefined;
  const known: Record<SsoProblem, string> = words.problems;
  return known[message as SsoProblem] ?? message;
}

export function lastTestLine(
  test: SsoTest | null,
  zone: string,
  words: SsoWords,
): string {
  if (!test) return words.lastTest.none;
  const template =
    test.result === "passed" ? words.lastTest.passed : words.lastTest.failed;
  const line = fillTemplate(template, {
    date: formatInstantDayWithYear(test.tested_at, zone),
    time: formatClock(test.tested_at, zone),
    zone,
  });
  return test.result === "failed" && test.reason
    ? `${line} · ${test.reason}`
    : line;
}

export function testLine(test: SsoTest, words: SsoWords): string {
  const { banners } = words;
  if (test.result === "failed") {
    return fillTemplate(banners.failed, { reason: test.reason ?? "" }).trim();
  }
  if (test.group_count === null) return banners.passedNoGroups;
  return fillTemplate(banners.passed, { count: test.group_count });
}
// J5's lines (J5 §8): a problem's text, the last-test line with the zone named, and the test banner's sentence.

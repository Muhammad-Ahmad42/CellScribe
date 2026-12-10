import {
  fillTemplate,
  formatClock,
  formatInstantDay,
  pluralTemplate,
  type ZoneClock,
} from "@/lib/format";

import type { Run } from "../schemas/run-schema";
import type { ProgressWords } from "./progress-words";

export type BannerKind =
  "done" | "failed" | "stopping" | "cancelled" | "replaced" | "partial";

export type BannerText = { kind: BannerKind; lead: string; body: string };

export function issuesLine(count: number, words: ProgressWords) {
  if (count === 0) return words.banners.doneNone;
  const forms = { one: words.banners.doneOne, other: words.banners.doneMany };
  return pluralTemplate(forms, count);
}

function failedBanner(run: Run, words: ProgressWords): BannerText {
  const failed = run.steps.find(({ state }) => state === "failed");
  const file = failed?.reason?.code === "file_unreadable";
  const step = failed ? words.steps[failed.key] : "";
  return {
    kind: "failed",
    lead: fillTemplate(words.banners.failedLead, { step }),
    body: file ? words.banners.failedFile : words.banners.failedRetry,
  };
}

function replacedBanner(
  run: Run,
  zone: string,
  words: ProgressWords,
): BannerText | null {
  const since = run.superseded_by_started_at;
  if (!since) return null;
  const date = formatInstantDay(since, zone);
  const time = formatClock(since, zone);
  return {
    kind: "replaced",
    lead: words.banners.replacedLead,
    body: fillTemplate(words.banners.replacedBody, { date, time }),
  };
}

function stateBanner(
  run: Run,
  clock: ZoneClock,
  words: ProgressWords,
): BannerText | null {
  const { banners } = words;
  const { zone } = clock;
  const time = run.finished_at ? formatClock(run.finished_at, zone) : "";
  if (run.state === "done") {
    const lead = fillTemplate(banners.doneLead, { time });
    const body = issuesLine(run.summary?.issues.all ?? 0, words);
    return { kind: "done", lead, body };
  }
  if (run.state === "failed") return failedBanner(run, words);
  if (run.state === "stopping") {
    return { kind: "stopping", lead: "", body: banners.stopping };
  }
  if (run.state === "cancelled") {
    const lead = fillTemplate(banners.cancelledLead, { time });
    return { kind: "cancelled", lead, body: banners.cancelledBody };
  }
  return run.state === "superseded" ? replacedBanner(run, zone, words) : null;
}

export function bannerOf(
  run: Run,
  clock: ZoneClock,
  words: ProgressWords,
): BannerText[] {
  const found = stateBanner(run, clock, words);
  const { partial } = run;
  const mark: BannerText | null = partial
    ? {
        kind: "partial",
        lead: fillTemplate(words.banners.partialLead, {
          received: partial.files_loaded,
          expected: partial.files_expected,
        }),
        body: words.banners.partialBody,
      }
    : null;
  return [found, mark].filter((each): each is BannerText => each !== null);
}
// The words of E5's banners for a run (E5 §8): the state's banner, then the partial-data banner when files are missing.

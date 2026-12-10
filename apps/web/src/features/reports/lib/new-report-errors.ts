import type { AppError } from "@/lib/errors";
import { displayName, fillTemplate } from "@/lib/format";

import type { NewReportIssue } from "./new-report-checks";
import type { NewReportWords } from "./new-report-words";

export type CreateBanner = {
  tone: "critical" | "warning";
  message: string;
  stop: "none" | "wait" | "forbidden";
};

export function refusedIssues(
  error: AppError,
  words: NewReportWords,
): NewReportIssue[] {
  return Object.entries(error.fields).flatMap(([pointer, details]) => {
    const code = error.codes[pointer]?.[0];
    const detail = displayName(details[0] ?? "");
    if (code === "no_analysed_day") {
      return [{ path: ["firstDay"], message: words.problems.noAnalysedDay }];
    }
    if (code === "unknown_cells") {
      const names = detail.split(": ").slice(1).join(": ");
      const message = fillTemplate(words.problems.unknownCells, { names });
      return [{ path: ["cellNames"], message }];
    }
    if (code === "list_not_usable") {
      return [{ path: ["listId"], message: words.problems.listNotUsable }];
    }
    if (code === "schedule_cells_not_allowed") {
      return [{ path: ["covers"], message: words.covers.scheduleLine }];
    }
    return [];
  });
}

export function bannerOf(error: AppError, words: NewReportWords): CreateBanner {
  const { banner } = words;
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    const message = fillTemplate(banner.rateLimited, { seconds });
    return { tone: "warning", message, stop: "wait" };
  }
  if (error.kind === "permission") {
    return { tone: "critical", message: banner.forbidden, stop: "forbidden" };
  }
  const message = error.cause === "timeout" ? banner.timeout : banner.failed;
  return { tone: "critical", message, stop: "none" };
}
// A refused create, placed (O10 §8): the 422's codes on their fields, or the banner a time-out, 5xx, 429 or 403 shows.

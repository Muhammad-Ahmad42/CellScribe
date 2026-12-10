import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";

import type { VisitFormValues } from "../schemas/visits-form-schema";
import type { VisitsFormWords } from "./visits-form-words";

export type FormIssue = { field: keyof VisitFormValues; message: string };

type Named = { id: string; name: string };

const CELL = /^\/cell_ids\/(\d+)$/;

export function refusedIssues(
  error: AppError,
  values: VisitFormValues,
  context: { words: VisitsFormWords; people: readonly Named[] },
): FormIssue[] {
  const { problems } = context.words;
  return Object.keys(error.fields).flatMap((pointer): FormIssue[] => {
    const cell = CELL.exec(pointer);
    if (cell) {
      const name = values.cells[Number(cell[1])]?.name ?? "";
      const message = fillTemplate(problems.unknownCell, { name });
      return [{ field: "cells", message }];
    }
    if (pointer === "/assignee_id") {
      const found = context.people.find(({ id }) => id === values.assigneeId);
      const message = fillTemplate(problems.assignee, {
        name: found?.name ?? "",
      });
      return [{ field: "assigneeId", message }];
    }
    return [];
  });
}

export function bannerOf(error: AppError, words: VisitsFormWords) {
  const { banner } = words;
  if (error.kind === "rate_limited") {
    const seconds = String(error.retryAfter ?? 0);
    const message = fillTemplate(banner.rateLimited, { seconds });
    return { toast: true, message };
  }
  const cause =
    error.kind === "permission"
      ? banner.forbidden
      : error.cause === "timeout"
        ? banner.timeout
        : banner.failed;
  const message = `${banner.lead} ${cause} ${banner.kept}`;
  return { toast: false, message };
}
// A refused plan, placed (K13 §8): the 422's pointers on their fields, a toast for 429, or the banner for anything else.

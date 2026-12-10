import { fillTemplate, formatInstantDayWithYear } from "@/lib/format";

import type { LibraryAction } from "../schemas/library-action-schema";
import type { ActionLibraryWords } from "./action-library-words";

type Words = ActionLibraryWords;

export function ownerLine(
  owner: string,
  reference: string | null,
  words: Words,
): string {
  return reference
    ? fillTemplate(words.row.ownerLine, { owner, reference })
    : owner;
}

export function hintLines(action: LibraryAction, words: Words): string[] {
  return action.hints.map(({ parameter, text }) =>
    fillTemplate(words.row.hint, {
      parameter: words.parameters[parameter],
      text,
    }),
  );
}

type Who = { id: string; name: string };

function byLine(template: string, who: Who, at: string, context: MetaContext) {
  const name = who.id === context.meId ? context.words.row.you : who.name;
  const date = formatInstantDayWithYear(at, context.zone);
  return fillTemplate(template, { name, date });
}

export type MetaContext = { words: Words; zone: string; meId: string | null };

export function metaLine(action: LibraryAction, context: MetaContext): string {
  const { row } = context.words;
  if (action.retired_at && action.retired_by) {
    return byLine(
      row.retiredLine,
      action.retired_by,
      action.retired_at,
      context,
    );
  }
  if (action.updated_at && action.updated_by) {
    return byLine(row.changed, action.updated_by, action.updated_at, context);
  }
  return byLine(row.added, action.written_by, action.created_at, context);
}

export function previewLine(
  values: { title: string; owner: string; reference: string },
  words: Words,
): string {
  const parts = [values.title, values.owner, values.reference]
    .map((part) => part.trim())
    .filter(Boolean);
  return fillTemplate(words.form.preview, { line: parts.join(" · ") });
}

export function countLine(count: number, words: Words): string {
  if (count === 0) return words.card.countNone;
  const template = count === 1 ? words.card.countOne : words.card.countOther;
  return fillTemplate(template, { count });
}

export function shownLine(count: number, words: Words): string {
  const template =
    count === 1 ? words.toolbar.shownOne : words.toolbar.shownOther;
  return fillTemplate(template, { count });
}
// J13's lines (J13 §4.1, §8): "owner · reference", the hints, who added, changed or retired it and when, the preview and the counts.

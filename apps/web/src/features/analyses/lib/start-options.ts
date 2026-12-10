import { fillTemplate, formatDayWithYear, pluralTemplate } from "@/lib/format";

import type {
  GroupPage,
  KpiDefinition,
  LoadDay,
} from "../schemas/start-reads-schema";
import type { StartField } from "../schemas/start-analysis-schema";
import type { StartWords } from "./start-words";

const GROUP_ORDER = ["region", "cluster", "vendor", "custom"] as const;

export function dayOptions(days: readonly LoadDay[], words: StartWords) {
  return days.map((day) => {
    const values = {
      day: formatDayWithYear(day.day),
      files: pluralTemplate(words.days.files, day.file_count),
    };
    const label =
      day.health_score === null
        ? fillTemplate(words.days.optionNoHealth, values)
        : fillTemplate(words.days.option, {
            ...values,
            score: day.health_score,
          });
    return { value: day.day, label };
  });
}

export function groupOptions(
  page: GroupPage | null,
  words: StartWords["cells"],
) {
  const groups = [...(page?.data ?? [])].sort(
    (one, other) =>
      GROUP_ORDER.indexOf(one.kind) - GROUP_ORDER.indexOf(other.kind) ||
      one.name.localeCompare(other.name),
  );
  return groups.map((group) => ({
    value: group.id,
    label: fillTemplate(words.groupOption, {
      name: group.name,
      cells: pluralTemplate(words.groupCells, group.cell_count),
    }),
  }));
}

export const kpiLabel = (kpi: KpiDefinition, words: StartWords) =>
  fillTemplate(words.kpis.option, { name: kpi.name, unit: kpi.unit });

export function messageFor(
  message: string | undefined,
  words: StartWords,
): string | undefined {
  if (!message) return undefined;
  const problems: Readonly<Record<string, string>> = words.problems;
  return problems[message] ?? message;
}

export type FieldMessages = Partial<Record<StartField, string>>;
// E2's choices as they read (E2 §6): the day options newest first, the groups by kind then name, a KPI with its unit, a field's message.

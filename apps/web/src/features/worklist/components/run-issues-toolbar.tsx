import { FilterBar } from "@/components/ui/filter-bar";
import { Chip } from "@/components/ui/chip";
import { FilterSelect } from "@/components/ui/filter-select";

import { fillWords } from "../lib/format-figures";
import type { IssuePage, Severity } from "../lib/worklist-types";
import type { RunIssuesWords } from "../lib/worklist-words";

type RunIssuesToolbarProps = {
  titleId: string;
  page: IssuePage | null;
  severity: Severity | null;
  words: RunIssuesWords;
  onSeverity: (severity: Severity | null) => void;
  onClearGroup: () => void;
};

const KEYS = ["all", "critical", "major", "minor"] as const;

export function RunIssuesToolbar(props: RunIssuesToolbarProps) {
  const { titleId, page, severity, words, onSeverity, onClearGroup } = props;
  const { own } = words;
  const options = KEYS.map((key) => ({
    value: key,
    label: fillWords(own[key], { count: page?.counts[key] ?? 0 }),
  }));
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 ps-card-inline pe-4 pt-card-head-start pb-3">
      <span className="flex flex-wrap items-center gap-3">
        <span className="flex flex-col">
          <h2 id={titleId} className="text-card-heading">
            {own.heading}
          </h2>
          <span className="text-meta text-text-muted">{own.line}</span>
        </span>
        {page?.group ? (
          <Chip active onRemove={onClearGroup} removeLabel={own.removeGroup}>
            {fillWords(own.groupChip, { name: page.group.name })}
          </Chip>
        ) : null}
      </span>
      <FilterBar>
        <FilterSelect
          label={own.severityLabel}
          options={options}
          value={severity ?? "all"}
          onValueChange={(value) =>
            onSeverity(value === "all" ? null : (value as Severity))
          }
        />
      </FilterBar>
    </div>
  );
}
// E6's issues toolbar (E6 §4): the title and its line, the group chip from M5's link, and the severity dropdown with its counts (P257).

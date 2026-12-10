import { severityValues } from "@cellscribe/contracts";

import { Icon } from "@/components/ui/icon";
import {
  octagonAlertGlyph,
  statusMinorGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";

import type { FiltersWords } from "../lib/filters-words";
import { FiltersCheckList } from "./filters-check-list";
import { FiltersSet } from "./filters-set";

const MARKS = {
  critical: { glyph: octagonAlertGlyph, tone: "text-critical" },
  major: { glyph: triangleAlertGlyph, tone: "text-warning" },
  minor: { glyph: statusMinorGlyph, tone: "text-text-muted" },
} as const;

type FiltersFieldSeverityProps = {
  words: FiltersWords;
  value: string[];
  onChange: (next: string[]) => void;
};

export function FiltersFieldSeverity(props: FiltersFieldSeverityProps) {
  const { words, value, onChange } = props;
  const options = severityValues.map((severity) => ({
    value: severity,
    label: (
      <span className="inline-flex items-center gap-1">
        <Icon
          glyph={MARKS[severity].glyph}
          size="sm"
          aria-hidden="true"
          className={MARKS[severity].tone}
        />
        {words.shared.severity[severity]}
      </span>
    ),
  }));
  return (
    <FiltersSet legend={words.own.severity} name="severity">
      <FiltersCheckList options={options} value={value} onChange={onChange} />
    </FiltersSet>
  );
}
// O15's Severity field (O15 §4, §12): Critical, Major and Minor, each its status icon and word, the icon hidden.

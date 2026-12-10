import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { SegmentedControl } from "@/components/ui/segmented-control";

import type { OperationsView } from "../hooks/use-operations-address";
import { hintText, isShort } from "../lib/operations-figures";
import type { OperationsWords } from "../lib/operations-words";
import type { Operations } from "../schemas/operations-schema";

type HealthHeadProps = {
  titleId: string;
  view: Operations;
  mode: OperationsView;
  onMode: (mode: OperationsView) => void;
  words: OperationsWords;
};

export function OperationsHealthHead(props: HealthHeadProps) {
  const { titleId, view, mode, onMode, words } = props;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <h2 id={titleId} className="text-card-heading">
        {words.health.title}
      </h2>
      <span className="text-meta text-text-muted">{hintText(view, words)}</span>
      {isShort(view) ? (
        <Pill tone="outline" icon={statusUnknownGlyph}>
          {words.health.notEnough}
        </Pill>
      ) : null}
      <SegmentedControl
        aria-label={words.health.viewName}
        className="ms-auto"
        value={mode}
        onChange={(next) => onMode(next === "table" ? "table" : "chart")}
        options={[
          { value: "chart", label: words.health.chart },
          { value: "table", label: words.health.table },
        ]}
      />
    </div>
  );
}
// The head of H3's Data health card (H3 §4, §8): the title, the hint, "Not enough data" for a short period, and the chart and table switch.

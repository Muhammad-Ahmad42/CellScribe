import { Pill } from "@/components/ui/pill";

import { stateLine, stateLook } from "../lib/data-sources-view";
import type { DataSourcesWords } from "../lib/data-sources-words";
import type { Source } from "../schemas/data-sources-schema";

type DataSourcesStateBlockProps = {
  source: Source;
  zone: string;
  unchecked: boolean;
  words: DataSourcesWords;
};

export function DataSourcesStateBlock(props: DataSourcesStateBlockProps) {
  const { source, zone, unchecked, words } = props;
  const look = stateLook(source.state);
  return (
    <div className="flex shrink grow-0 basis-approval-why flex-col items-start gap-stack-text text-secondary max-tablet:grow max-tablet:basis-full">
      <span className="text-label tracking-label text-text-muted">
        {words.state}
      </span>
      {unchecked ? (
        <>
          <span aria-hidden="true">{words.rows.dash}</span>
          <span className="text-text-muted">{words.banners.partialCard}</span>
        </>
      ) : (
        <>
          <Pill tone={look.tone} icon={look.icon}>
            {words.pills[source.state]}
          </Pill>
          <span className="text-text-muted tabular-nums">
            {stateLine(source, zone, words)}
          </span>
        </>
      )}
    </div>
  );
}
// A source's state block (J7 §4, §8): the "State" label, its pill with icon and word and its line, or a dash when it went unchecked.

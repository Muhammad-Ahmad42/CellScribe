import { Fragment } from "react";

import type { FactLine } from "../lib/fact-lines";

type FigureSourceFactsProps = { lines: readonly FactLine[]; zoneLine: string };

export function FigureSourceFacts({ lines, zoneLine }: FigureSourceFactsProps) {
  return (
    <div className="flex flex-col gap-2">
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-meta-list gap-y-1 text-secondary max-tablet:grid-cols-1 max-tablet:gap-y-0">
        {lines.map((line) => (
          <Fragment key={line.id}>
            <dt className="text-text-muted max-tablet:mb-stack-text">
              {line.term}
            </dt>
            <dd
              aria-label={line.name}
              className={
                line.mono
                  ? "m-0 font-mono text-code wrap-anywhere max-tablet:mb-figure-source-row"
                  : "m-0 tabular-nums max-tablet:mb-figure-source-row"
              }
            >
              {line.value}
              {line.hint ? (
                <span className="block font-sans text-meta text-text-muted">
                  {line.hint}
                </span>
              ) : null}
            </dd>
          </Fragment>
        ))}
      </dl>
      <p className="m-0 text-meta text-text-muted">{zoneLine}</p>
    </div>
  );
}
// O5's description (O5 §4): terms in Mist, figures in tabular numerals, hashes in mono, stacked term over value on a phone.

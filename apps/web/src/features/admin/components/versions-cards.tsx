import { fillTemplate } from "@/lib/format";

import type { DeploymentWords } from "../lib/deployment-words";
import type { VersionRow } from "../lib/deployment-view";
import { DeploymentStatusPill } from "./deployment-status-pill";

type VersionsCardsProps = {
  rows: readonly VersionRow[];
  words: DeploymentWords["versions"];
};

export function VersionsCards({ rows, words }: VersionsCardsProps) {
  return (
    <ul
      aria-label={words.caption}
      className="flex flex-col gap-2 tablet:hidden"
    >
      {rows.map((row) => (
        <li
          key={row.version}
          className="flex flex-col gap-1 rounded-md border border-border px-3 py-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium tabular-nums">{row.version}</span>
            <DeploymentStatusPill installed={row.installed} words={words} />
          </div>
          {row.released ? (
            <span className="text-secondary text-text-muted tabular-nums">
              {fillTemplate(words.releasedOn, { date: row.released })}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
// J17's versions on a phone (J17 §10): one card per version with its status, then "Released {date}".

import Link from "next/link";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { TextLink } from "@/components/ui/text-link";
import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { fill, pairText } from "../lib/cell-page-figures";
import type { NeighbourFinding } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";

type CellPageFindingsProps = {
  workspaceId: string;
  day: string;
  findings: NeighbourFinding[];
  words: CellPageWords;
};

export function CellPageFindings(props: CellPageFindingsProps) {
  const { workspaceId, day, findings, words } = props;
  const own = words.neighbours;
  return (
    <Card asChild padding="side" className="flex flex-col gap-3">
      <section aria-label={own.findings}>
        <CardHead title={own.findings} />
        {findings.length === 0 ? (
          <p className="text-meta text-text-muted">
            {fill(own.noFindings, { day })}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {findings.map((finding) => (
              <li
                key={`${finding.kind}-${finding.cell.id}`}
                className="flex flex-col gap-1 py-2"
              >
                <span className="font-medium">{own.kinds[finding.kind]}</span>
                <span className="flex flex-wrap gap-x-2 text-meta text-text-muted tabular-nums">
                  <TextLink asChild>
                    <Link
                      href={hrefFor("network.cell", {
                        workspaceId,
                        cellId: String(finding.cell.id),
                      })}
                    >
                      {displayName(finding.cell.name)}
                    </Link>
                  </TextLink>
                  {finding.value === null
                    ? null
                    : pairText(
                        finding.value,
                        finding.normal,
                        finding.unit ?? "",
                        words,
                      )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Card>
  );
}
// D5's Findings (D5 §4, §8): neighbour outage, failing handover pair or overshooting, each with its cell and "{value} vs {normal}".

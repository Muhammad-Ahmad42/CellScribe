import { useId } from "react";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate, pluralTemplate } from "@/lib/format";

import type { SitesWords } from "../lib/sites-words";
import type { SitesImportResult } from "../store/sites-import-store";

type SitesImportSummaryProps = {
  words: SitesWords;
  result: SitesImportResult;
  onClose: () => void;
};

export function SitesImportSummary({
  words,
  result,
  onClose,
}: SitesImportSummaryProps) {
  const copy = words.importPanel;
  const listId = useId();
  const summary = fillTemplate(copy.summary, {
    sites: result.sitesAdded,
    cells: result.cellsUpdated,
    skipped: result.skipped,
  });
  return (
    <div className="flex flex-col gap-3">
      <div role="status" className="flex flex-col gap-1">
        <span className="text-card-heading">{copy.doneTitle}</span>
        <span className="text-secondary tabular-nums">{summary}</span>
      </div>
      {result.skipped > 0 ? (
        <Banner
          tone="warning"
          icon={triangleAlertGlyph}
          aria-describedby={listId}
        >
          <strong className="font-semibold">
            {pluralTemplate(
              { one: copy.skippedOne, other: copy.skippedOther },
              result.skipped,
            )}
          </strong>
          <ul
            id={listId}
            className="m-0 mt-1 flex list-none flex-col gap-1 p-0 tabular-nums"
          >
            {result.rejects.map((reject) => (
              <li key={reject.row}>
                {fillTemplate(copy.row, {
                  row: String(reject.row),
                  reason: reject.reason.text,
                })}
              </li>
            ))}
          </ul>
        </Banner>
      ) : null}
      <Button
        kind="tertiary"
        size="sm"
        className="self-start"
        onClick={onClose}
      >
        {copy.close}
      </Button>
    </div>
  );
}
// J9's import result (J9 §8): "Import finished" with its counts, the skipped rows as a list under a warning Banner, and "Close".

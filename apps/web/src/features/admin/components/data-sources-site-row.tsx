"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import {
  circleCheckGlyph,
  fileSpreadsheetGlyph,
  xGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { Progress } from "@/components/ui/progress";
import { displayName, fillTemplate } from "@/lib/format";

import { siteRowView } from "../lib/data-sources-site-row-view";
import type { DataSourcesWords } from "../lib/data-sources-words";
import type { SiteRow } from "../store/data-sources-upload-store";

type SiteRowProps = {
  row: SiteRow;
  words: DataSourcesWords;
  onStop: () => void;
  onRetry: () => void;
};

export function DataSourcesSiteRow({
  row,
  words,
  onStop,
  onRetry,
}: SiteRowProps) {
  const name = displayName(row.name);
  const view = siteRowView(row, words);
  return (
    <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 tablet:grid-cols-[auto_1fr_auto]">
      <Icon
        glyph={fileSpreadsheetGlyph}
        size="lg"
        className="text-text-muted"
      />
      <div className="flex min-w-0 flex-col gap-1">
        <span className="flex flex-wrap gap-x-2">
          <span className="font-medium wrap-anywhere">{name}</span>
          <span className="text-text-muted tabular-nums">{view.size}</span>
        </span>
        {row.phase === "uploading" ? (
          <Progress
            value={row.percent}
            label={fillTemplate(words.sites.progress, { name })}
          />
        ) : null}
        {view.line ? (
          <span className="text-meta text-text-muted">{view.line}</span>
        ) : null}
      </div>
      <div className="col-span-2 flex flex-wrap items-center gap-2 tablet:col-span-1 tablet:justify-end">
        {row.phase === "done" ? (
          <Pill tone="success" icon={circleCheckGlyph}>
            {view.status}
          </Pill>
        ) : (
          <span className="text-secondary tabular-nums">{view.status}</span>
        )}
        {row.phase === "uploading" ? (
          <IconButton
            size="sm"
            icon={xGlyph}
            label={fillTemplate(words.sites.stop, { name })}
            onClick={onStop}
          />
        ) : null}
        {view.retry ? (
          <Button kind="tertiary" size="sm" onClick={onRetry}>
            {words.retry}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
// The site file's row in E3's grid (J7 §4, §8): icon, name and size over its Progress or line, then its state, Stop or Retry.

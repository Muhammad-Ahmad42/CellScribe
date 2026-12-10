"use client";

import { RuleRow } from "@/components/ui/rule-row";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";
import { mergeClasses } from "@/lib/styling/variants";

import { testView } from "../lib/data-sources-test-view";
import { lastFileText } from "../lib/data-sources-view";
import type { DataSourcesWords } from "../lib/data-sources-words";
import type { Source } from "../schemas/data-sources-schema";
import { DataSourcesRowLink } from "./data-sources-row-link";

export const ROW_CLASS =
  "tablet:items-center max-tablet:flex-col max-tablet:gap-1";

const TEST_TONES = {
  neutral: "",
  warning: "text-warning",
  critical: "text-critical",
} as const;

type FileRowsProps = {
  workspaceId: string;
  source: Source;
  zone: string;
  words: DataSourcesWords;
};

export function DataSourcesFileRows(props: FileRowsProps) {
  const { workspaceId, source, zone, words } = props;
  const health = useCan("loads.read");
  const loadId = source.last_file?.load_id;
  const test = testView(source.last_test, zone, words);
  const mapping = hrefFor(
    "settings.fileFormats",
    { workspaceId },
    {
      source: source.id,
    },
  );
  const file = (
    <span className="flex flex-wrap items-center justify-end gap-x-2">
      <span className="wrap-anywhere tabular-nums">
        {lastFileText(source, zone, words)}
      </span>
      {health && loadId ? (
        <DataSourcesRowLink
          href={hrefFor("analyses.dataHealth", { workspaceId, loadId })}
          label={words.rows.openDataHealth}
        />
      ) : null}
    </span>
  );
  const tested = (
    <span className="flex flex-wrap items-center justify-end gap-x-2">
      <span className={mergeClasses("tabular-nums", TEST_TONES[test.tone])}>
        {test.text}
      </span>
      {test.mapping ? (
        <DataSourcesRowLink href={mapping} label={words.rows.openMapping} />
      ) : null}
    </span>
  );
  return (
    <>
      <RuleRow
        described
        className={ROW_CLASS}
        item={words.rows.lastFile}
        approver={file}
      />
      <RuleRow
        described
        className={ROW_CLASS}
        item={words.rows.lastTest}
        approver={tested}
      />
    </>
  );
}
// A source's "Last file" and "Last test" rows (J7 §8): the file with "Open data health", the test with the mapping link on problems.

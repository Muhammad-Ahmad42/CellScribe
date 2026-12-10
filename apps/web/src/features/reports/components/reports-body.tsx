import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { Resource } from "@/lib/store";

import type { ReportListWords } from "../lib/report-list-words";
import type { RowView } from "../lib/report-list-view";
import type { MoreState, ReportList } from "../store/reports-list-store";
import { ReportsCards } from "./reports-cards";
import { ReportsEmpty } from "./reports-empty";
import { ReportsFooter } from "./reports-footer";
import { ReportsSkeleton } from "./reports-skeleton";
import { ReportsTable } from "./reports-table";

export type ReportsBodyProps = {
  words: ReportListWords;
  access: AccessWords;
  resource: Resource<ReportList>;
  rows: readonly RowView[];
  more: MoreState;
  filtered: boolean;
  onClear: () => void;
  onCreate: () => void;
  onRetry: () => void;
  onMore: () => void;
};

export function ReportsBody(props: ReportsBodyProps) {
  const { words, access, resource, rows, more } = props;
  if (resource.status === "error") {
    return (
      <PartError
        className="m-4 mt-0 panel-backdrop-none"
        title={words.error}
        error={resource.error}
        access={access}
        onRetry={props.onRetry}
      />
    );
  }
  if (!resource.data) return <ReportsSkeleton />;
  if (resource.status === "empty") {
    const { filtered, onClear, onCreate } = props;
    return <ReportsEmpty {...{ words, filtered, onClear, onCreate }} />;
  }
  return (
    <>
      <ReportsTable rows={rows} words={words} />
      <ReportsCards rows={rows} words={words} />
      <ReportsFooter
        words={words}
        shown={rows.length}
        hasMore={Boolean(resource.data.nextCursor)}
        loading={more.status === "loading"}
        onMore={props.onMore}
      />
    </>
  );
}
// The frame's body under G1's toolbar (G1 §8): rows loading, the error with Retry, an empty list, or the table, the cards and the footer.

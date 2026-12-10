import type { ReactNode } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { Resource } from "@/lib/store";

import { lacksHistory } from "../lib/forecast-text";
import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast } from "../schemas/forecast-schema";
import type { ForecastList, ForecastMoreState } from "../store/forecasts-store";
import { ForecastCards } from "./forecast-cards";
import { ForecastEmpty } from "./forecast-empty";
import { ForecastFooter } from "./forecast-footer";
import { ForecastNotEnough } from "./forecast-not-enough";
import { ForecastSkeleton } from "./forecast-skeleton";
import { ForecastTable } from "./forecast-table";

export type ForecastBodyProps = {
  workspaceId: string;
  words: ForecastWords;
  access: AccessWords;
  resource: Resource<ForecastList>;
  list: ForecastList | null;
  more: ForecastMoreState;
  chosen: number | null;
  groupName: string | null;
  detail: ReactNode;
  onPick: (row: Forecast) => void;
  onAllGroups: () => void;
  onRetry: () => void;
  onMore: () => void;
};

export function ForecastBody(props: ForecastBodyProps) {
  const { workspaceId, words, resource, list, more } = props;
  if (resource.status === "error") {
    return (
      <PartError
        className="m-4 mt-0 panel-backdrop-none"
        title={words.error}
        error={resource.error}
        access={props.access}
        onRetry={props.onRetry}
      />
    );
  }
  if (!list) return <ForecastSkeleton />;
  if (list.rows.length === 0) {
    const group = props.groupName;
    return (
      <ForecastEmpty
        {...{ workspaceId, group, words }}
        onAllGroups={props.onAllGroups}
      />
    );
  }
  if (lacksHistory(list.rows)) {
    return (
      <ForecastNotEnough
        {...{ workspaceId, words }}
        loadId={list.latest_load_id}
      />
    );
  }
  const shared = {
    rows: list.rows,
    chosen: props.chosen,
    hourly: list.granularity === "hourly",
    words,
    onPick: props.onPick,
  };
  return (
    <>
      <ForecastTable {...shared} group={props.groupName ?? words.allGroups} />
      <ForecastCards {...shared} detail={props.detail} />
      <ForecastFooter
        words={words}
        shown={list.rows.length}
        total={list.total}
        hasMore={Boolean(list.next_cursor)}
        more={more}
        onMore={props.onMore}
      />
    </>
  );
}
// The table card's body under D8's toolbar (D8 §8): rows loading, the error with Retry, empty, not enough data, or the rows and footer.

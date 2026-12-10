import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { Resource } from "@/lib/store";

import type { ChangesWords } from "../lib/changes-words";
import type { ChangeList, ChangesMoreState } from "../store/changes-list-store";
import { ChangesCards } from "./changes-cards";
import { ChangesEmpty } from "./changes-empty";
import { ChangesFooter } from "./changes-footer";
import { ChangesSkeleton } from "./changes-skeleton";
import { ChangesTable } from "./changes-table";

export type ChangesBodyProps = {
  workspaceId: string;
  zone: string;
  words: ChangesWords;
  access: AccessWords;
  resource: Resource<ChangeList>;
  list: ChangeList | null;
  more: ChangesMoreState;
  filtered: boolean;
  canRegister: boolean;
  onShowAll: () => void;
  onRegister: () => void;
  onRetry: () => void;
  onMore: () => void;
};

export function ChangesBody(props: ChangesBodyProps) {
  const { workspaceId, zone, words, resource, list } = props;
  if (resource.status === "error") {
    return (
      <PartError
        className="m-4 panel-backdrop-none"
        title={words.error}
        error={resource.error}
        access={props.access}
        onRetry={props.onRetry}
      />
    );
  }
  if (!list) return <ChangesSkeleton />;
  if (list.rows.length === 0) {
    const { filtered, canRegister, onShowAll, onRegister } = props;
    return (
      <ChangesEmpty
        {...{ filtered, canRegister, words, onShowAll, onRegister }}
      />
    );
  }
  const shared = { workspaceId, rows: list.rows, zone, words };
  return (
    <>
      <ChangesTable {...shared} />
      <ChangesCards {...shared} />
      <ChangesFooter
        words={words}
        shown={list.rows.length}
        total={list.total}
        hasMore={Boolean(list.next_cursor)}
        more={props.more}
        onMore={props.onMore}
      />
    </>
  );
}
// The table card's body (D9 §8): rows loading, the error with Retry, empty or filtered empty, or the table, phone cards and footer.

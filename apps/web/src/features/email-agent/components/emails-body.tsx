import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { Resource } from "@/lib/store";

import type { EmailRowView } from "../lib/email-row-view";
import type { EmailsWords } from "../lib/emails-words";
import type { EmailList, MoreState } from "../store/emails-store";
import { EmailCards } from "./email-cards";
import { EmailsEmpty } from "./emails-empty";
import { EmailsFooter } from "./emails-footer";
import { EmailsSkeleton } from "./emails-skeleton";
import { EmailsTable } from "./emails-table";

export type EmailsBodyProps = {
  workspaceId: string;
  words: EmailsWords;
  access: AccessWords;
  zone: string;
  canOpen: boolean;
  resource: Resource<EmailList>;
  rows: readonly EmailRowView[];
  more: MoreState;
  filtered: boolean;
  onClear: () => void;
  onRetry: () => void;
  onMore: () => void;
};

export function EmailsBody(props: EmailsBodyProps) {
  const { workspaceId, words, access, resource, rows, more } = props;
  if (resource.status === "error") {
    return (
      <PartError
        nested
        className="m-4 mt-0"
        title={words.error}
        error={resource.error}
        access={access}
        onRetry={props.onRetry}
      />
    );
  }
  if (!resource.data) return <EmailsSkeleton />;
  if (resource.status === "empty") {
    const { filtered, onClear } = props;
    return <EmailsEmpty {...{ workspaceId, words, filtered, onClear }} />;
  }
  const { zone, canOpen } = props;
  return (
    <>
      <EmailsTable {...{ rows, words, zone, canOpen }} />
      <EmailCards {...{ rows, words, canOpen }} />
      <EmailsFooter
        words={words}
        shown={rows.length}
        hasMore={Boolean(resource.data.nextCursor)}
        loading={more.status === "loading"}
        onMore={props.onMore}
      />
    </>
  );
}
// The frame's body under F2's toolbar (F2 §8): rows loading, the error with Retry, an empty list, or the table, the cards and the footer.

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { Resource } from "@/lib/store";

import type { DeviceView } from "../lib/devices-view";
import type { DevicesWords } from "../lib/devices-words";
import type { DeviceList, DevicesMoreState } from "../store/devices-store";
import { DevicesCards } from "./devices-cards";
import { DevicesEmpty } from "./devices-empty";
import { DevicesFooter } from "./devices-footer";
import { DevicesSkeleton } from "./devices-skeleton";
import { DevicesTable } from "./devices-table";

export type DevicesBodyProps = {
  words: DevicesWords;
  access: AccessWords;
  resource: Resource<DeviceList>;
  rows: readonly DeviceView[];
  more: DevicesMoreState;
  allowed: boolean;
  reason: string | undefined;
  onIssue: () => void;
  onRevoke: (view: DeviceView) => void;
  onRetry: () => void;
  onMore: () => void;
};

export function DevicesBody(props: DevicesBodyProps) {
  const { words, access, resource, rows, more, onRevoke } = props;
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
  if (!resource.data) return <DevicesSkeleton />;
  if (resource.status === "empty") {
    const { allowed, reason, onIssue } = props;
    return <DevicesEmpty {...{ words, allowed, reason, onIssue }} />;
  }
  return (
    <>
      <DevicesTable {...{ rows, words, onRevoke }} />
      <DevicesCards {...{ rows, words, onRevoke }} />
      <DevicesFooter
        words={words.foot}
        shown={rows.length}
        hasMore={Boolean(resource.data.next_cursor)}
        loading={more.status === "loading"}
        failed={more.status === "error"}
        onMore={props.onMore}
      />
    </>
  );
}
// J16's frame body (J16 §8): rows loading, the error with Retry, the empty state, or the table, the cards and the footer.

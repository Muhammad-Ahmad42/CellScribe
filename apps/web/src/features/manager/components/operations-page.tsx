"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { fillTemplate, formatShortDay } from "@/lib/format";
import { useWorkspace } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import { useOperations } from "../hooks/use-operations";
import {
  useOperationsPeriod,
  useOperationsView,
} from "../hooks/use-operations-address";
import type { OperationsWords } from "../lib/operations-words";
import { OperationsBanners } from "./operations-banners";
import { OperationsBody } from "./operations-body";
import { OperationsHeader } from "./operations-header";

export type OperationsPageProps = {
  workspaceId: string;
  words: OperationsWords;
  access: AccessWords;
};

export function OperationsPage(props: OperationsPageProps) {
  const { workspaceId, words, access } = props;
  const [period, setPeriod] = useOperationsPeriod();
  const [mode, setMode] = useOperationsView();
  const { show } = useToast();
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const read = useOperations(
    workspaceId,
    period,
    setPeriod,
    (error, held, asked) => {
      const inline = words.period.inline[asked];
      const message = fillTemplate(words.period.failed, { period: inline });
      show({
        tone: "alert",
        message,
        retryAfter: error.retryAfter ?? undefined,
      });
      setPeriod(held.period);
    },
  );
  const { shown, pending, resource } = read;
  if (!shown && showsInPlace(resource.error)) {
    return (
      <FailedInPlace
        {...{ workspaceId, access }}
        error={resource.error}
        page={words.title}
      />
    );
  }
  return (
    <>
      <OperationsHeader
        {...{ workspaceId, period, words }}
        onPeriod={read.choose}
      />
      {shown && !pending ? (
        <p role="status" className="sr-only">
          {fillTemplate(words.period.showing, {
            from: formatShortDay(shown.from),
            to: formatShortDay(shown.to),
          })}
        </p>
      ) : null}
      {shown ? (
        <OperationsBanners {...{ workspaceId, zone, words }} view={shown} />
      ) : null}
      <OperationsBody
        {...{ workspaceId, read, mode, words, access }}
        onMode={setMode}
      />
    </>
  );
}
// H3 Operations (H3 §4): the header with the period dropdown, the banners and the body; a failed period change keeps the last one.

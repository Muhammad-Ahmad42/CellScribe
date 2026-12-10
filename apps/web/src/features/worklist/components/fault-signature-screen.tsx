"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useCan, useWorkspace } from "@/lib/session";

import { useFaultSignatureView } from "../hooks/use-fault-signature-view";
import { countsLine } from "../lib/fault-signature-text";
import type { FaultSignatureWords } from "../lib/fault-signature-words";
import { FaultSignatureBanners } from "./fault-signature-banners";
import { FaultSignatureBody } from "./fault-signature-body";
import { FaultSignatureFilter } from "./fault-signature-filter";

export type FaultSignatureScreenProps = {
  workspaceId: string;
  words: FaultSignatureWords;
  accessWords: AccessWords;
};

export function FaultSignatureScreen(props: FaultSignatureScreenProps) {
  const { workspaceId, words, accessWords } = props;
  const allowed = useCan("fault_signatures.read");
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const view = useFaultSignatureView(workspaceId, allowed);
  const { resource } = view.read;
  if (showsInPlace(resource.error)) {
    const { error } = resource;
    return <FailedInPlace {...{ workspaceId, error }} access={accessWords} />;
  }
  const { page } = view;
  return (
    <>
      <PageHeader
        title={words.own.title}
        description={
          page ? (
            countsLine(words.own, page, zone)
          ) : (
            <Skeleton className="h-4 w-card-table" />
          )
        }
      />
      <FaultSignatureBanners
        words={words}
        zone={zone}
        stale={resource.stale}
        partial={resource.partial}
      />
      <FaultSignatureFilter
        words={words}
        family={view.family}
        count={page ? page.data.length : null}
        onFamily={view.chooseFamily}
      />
      <FaultSignatureBody workspaceId={workspaceId} view={view} words={words} />
    </>
  );
}
// D7, Fault signatures (D7 §1 to §13): the rules read by family and sort, A8 or A9 in place, the banners, the filter and the table.

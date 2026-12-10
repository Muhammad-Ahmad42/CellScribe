"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import { useConfirmLeave } from "@/lib/unsaved";

import { useSourceTabs } from "../hooks/use-column-map";
import { useFileFormatsQuery } from "../hooks/use-file-formats-query";
import type { FileFormatsWords } from "../lib/file-formats-words";
import { FileFormatsBody } from "./file-formats-body";
import { FileFormatsHeader } from "./file-formats-header";
import { FileFormatsSkeleton } from "./file-formats-skeleton";

export type FileFormatsPageProps = {
  workspaceId: string;
  words: FileFormatsWords;
  access: AccessWords;
};

export function FileFormatsPage({
  workspaceId,
  words,
  access,
}: FileFormatsPageProps) {
  const query = useFileFormatsQuery();
  const read = useSourceTabs(workspaceId, query.source);
  const confirmLeave = useConfirmLeave();
  const { error, status } = read.resource;
  if (showsInPlace(error)) {
    return (
      <FailedInPlace
        workspaceId={workspaceId}
        page={words.title}
        error={error}
        access={access}
      />
    );
  }
  const header = (
    <FileFormatsHeader
      workspaceId={workspaceId}
      fromSetup={query.fromSetup}
      words={words}
    />
  );
  if (status === "error") {
    return (
      <>
        {header}
        <PartError
          title={words.mapping.errorTitle}
          error={error}
          access={access}
          onRetry={read.retry}
        />
      </>
    );
  }
  const tab = read.tabs.find((each) => each.id === read.sourceId);
  if (!tab) return <FileFormatsSkeleton words={words} />;
  const onSource = async (sourceId: string, dirty: boolean) => {
    if (dirty && !(await confirmLeave("leave"))) return;
    query.chooseSource(sourceId);
  };
  return (
    <>
      {header}
      <FileFormatsBody
        workspaceId={workspaceId}
        tabs={read.tabs}
        tab={tab}
        unmappedOnly={query.unmappedOnly}
        words={words}
        access={access}
        onSource={(sourceId, dirty) => void onSource(sourceId, dirty)}
        onShow={query.chooseShow}
      />
    </>
  );
}
// J8 File formats and mapping (J8 §4, §8): the header, then the body for the source shown; loading, its error, or A8 or A9 in place.

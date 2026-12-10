import { PartError } from "@/components/feedback/part-error";

import type { FaultSignatureView } from "../hooks/use-fault-signature-view";
import type { FaultSignatureWords } from "../lib/fault-signature-words";
import { FaultSignatureCards } from "./fault-signature-cards";
import { FaultSignatureEmpty } from "./fault-signature-empty";
import { FaultSignatureSkeleton } from "./fault-signature-skeleton";
import { FaultSignatureTable } from "./fault-signature-table";

type FaultSignatureBodyProps = {
  workspaceId: string;
  view: FaultSignatureView;
  words: FaultSignatureWords;
};

export function FaultSignatureBody(props: FaultSignatureBodyProps) {
  const { workspaceId, view, words } = props;
  const { resource, retry } = view.read;
  const { page } = view;
  if (resource.status === "error") {
    return (
      <PartError
        title={words.own.error}
        error={resource.error}
        access={words.states}
        onRetry={retry}
      />
    );
  }
  if (!page) return <FaultSignatureSkeleton />;
  if (page.data.length === 0 && resource.status !== "loading") {
    return (
      <FaultSignatureEmpty
        words={words}
        family={view.family}
        onClear={() => view.chooseFamily(null)}
      />
    );
  }
  const busy = resource.status === "loading";
  return (
    <>
      <FaultSignatureTable {...{ workspaceId, page, view, words, busy }} />
      <FaultSignatureCards {...{ workspaceId, page, view, words }} />
    </>
  );
}
// D7's body under its filter (D7 §8): the error with Retry, the skeleton, the empty forms, or the table with its phone cards.

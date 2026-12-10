import type { ReactNode } from "react";

import { Scrim } from "@/components/overlays/scrim";

import { doc } from "../doc-styles";

const PLACEHOLDER = "rounded-lg border border-border bg-surface-1";

type DialogStageProps = {
  block?: boolean;
  caption: string;
  note: string;
  children: ReactNode;
};

export function DialogStage({
  block,
  caption,
  note,
  children,
}: DialogStageProps) {
  return (
    <div className="flex flex-col gap-(--doc-dialogs-caption-gap)">
      <div className={`${doc.stage} h-(--doc-dialogs-stage-height)`}>
        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col gap-3 p-4"
        >
          <div className="h-(--doc-dialogs-bar-height) rounded-md border border-border bg-surface-1" />
          {block ? (
            <div className={`h-(--doc-dialogs-block-height) ${PLACEHOLDER}`} />
          ) : null}
          <div className={`flex-1 ${PLACEHOLDER}`} />
        </div>
        <Scrim className="absolute" initial={false} />
        {children}
      </div>
      <div className="flex flex-col gap-(--doc-dialogs-caption-lines)">
        <span className={doc.h3}>{caption}</span>
        <span className={doc.note}>{note}</span>
      </div>
    </div>
  );
}
// One stage of the Dialogs row: a page sketch under the scrim, the dialog drawn on it, and its caption below.

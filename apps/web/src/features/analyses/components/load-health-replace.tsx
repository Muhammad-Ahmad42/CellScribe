"use client";

import { createElement, useId } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { ActionButton } from "@/components/ui/action-button";
import { ACCEPTED_FILES } from "../lib/file-checks";
import { createChunk } from "@/lib/chunks";
import { displayName, fillTemplate } from "@/lib/format";

import { useReplaceFile } from "../hooks/use-replace-file";
import type { LoadHealthWords } from "../lib/load-health-words";
import type { LoadHealthReplaceDialogProps } from "./load-health-replace-dialog";

const dialog = createChunk<LoadHealthReplaceDialogProps>(
  async () =>
    (await import("./load-health-replace-dialog")).LoadHealthReplaceDialog,
);

type LoadHealthReplaceProps = {
  workspaceId: string;
  fileName: string;
  loadId: string;
  period: string;
  allowed: boolean;
  reason: string | null;
  block?: boolean;
  words: LoadHealthWords["replace"];
};

export function LoadHealthReplace(props: LoadHealthReplaceProps) {
  const { workspaceId, loadId, period } = props;
  const fileName = displayName(props.fileName);
  const { allowed, reason, block, words } = props;
  const buttonId = useId();
  const inputId = useId();
  const replace = useReplaceFile({
    ...{ workspaceId, words, fileName, loadId, inputId },
  });
  const open = replace.picked !== null;
  const view = useOpenedPart(dialog, {
    open,
    failed: words.openFailed,
    onFailed: replace.cancel,
  });
  const close = () => {
    replace.cancel();
    requestAnimationFrame(() => document.getElementById(buttonId)?.focus());
  };
  return (
    <>
      <ActionButton
        id={buttonId}
        kind="tertiary"
        size="sm"
        block={block}
        allowed={allowed}
        reason={reason}
        aria-label={fillTemplate(words.name, { file: fileName })}
        onClick={replace.choose}
      >
        {words.action}
      </ActionButton>
      <input
        id={inputId}
        type="file"
        hidden
        accept={ACCEPTED_FILES}
        aria-label={fillTemplate(words.input, { file: fileName })}
        onChange={replace.pick}
      />
      {open && view
        ? createElement(view, {
            title: fillTemplate(words.title, { file: fileName }),
            body: fillTemplate(words.body, { period }),
            keep: words.keep,
            confirm: words.confirm,
            onConfirm: replace.confirm,
            onClose: close,
          })
        : null}
    </>
  );
}
// "Replace" on a file's row (E4 §7, §9): the chooser, then O13 as it opens; on confirm the upload starts, on close focus returns here.

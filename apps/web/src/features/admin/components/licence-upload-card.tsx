"use client";

import { useId } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { useLicenceChoice } from "../hooks/use-licence-choice";
import type { useLicenceInstall } from "../hooks/use-licence-install";
import type { LicenceWords } from "../lib/licence-words";
import { LicenceDrop } from "./licence-drop";
import { LicenceFileRow } from "./licence-file-row";

type LicenceUploadCardProps = {
  words: LicenceWords;
  canUpload: boolean;
  choice: ReturnType<typeof useLicenceChoice>;
  install: ReturnType<typeof useLicenceInstall>;
};

export function LicenceUploadCard(props: LicenceUploadCardProps) {
  const { words, canUpload, choice, install } = props;
  const { upload } = words;
  const { chosen, line } = choice;
  const headId = useId();
  const errorId = useId();
  const ready = canUpload && chosen !== null && chosen.problem === null;
  const reason = canUpload ? upload.nothing : upload.noManage;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-4">
      <section aria-labelledby={headId}>
        <CardHead title={<span id={headId}>{upload.title}</span>} />
        <p className="text-secondary text-text-muted">{upload.line}</p>
        <LicenceDrop
          words={upload}
          allowed={canUpload}
          describedBy={line ? errorId : undefined}
          onFiles={choice.choose}
        />
        {chosen ? (
          <LicenceFileRow
            file={chosen.file}
            words={upload}
            disabled={install.busy}
            onRemove={() => choice.clear(true)}
          />
        ) : null}
        <p
          id={errorId}
          role="alert"
          className={line ? "text-secondary text-critical" : "sr-only"}
        >
          {line}
        </p>
        <div className="flex flex-wrap items-center justify-end gap-3 max-tablet:flex-col-reverse max-tablet:items-stretch">
          <Button
            kind="tertiary"
            disabled={!canUpload || install.busy || (!chosen && !line)}
            onClick={() => choice.clear(false)}
          >
            {upload.cancel}
          </Button>
          <ActionButton
            kind="primary"
            allowed={ready}
            reason={reason}
            loading={install.busy}
            onClick={install.install}
          >
            {upload.install}
          </ActionButton>
        </div>
        <VisuallyHidden role="status">{choice.status || null}</VisuallyHidden>
      </section>
    </Card>
  );
}
// J19's Upload a new licence card (J19 §4, §7): the Dropzone, the chosen file's row, its line, and Install licence with Cancel.

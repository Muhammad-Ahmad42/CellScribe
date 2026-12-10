"use client";

import { Button } from "@/components/ui/button";
import { Dropzone } from "@/components/ui/dropzone";
import { Icon } from "@/components/ui/icon";
import { circleAlertGlyph, uploadGlyph } from "@/components/ui/icons";
import { displayName, fillTemplate } from "@/lib/format";

import type { SitesImportView } from "../hooks/use-sites-import";
import { ACCEPTED_SITES_FILES } from "../lib/sites-file-checks";
import type { SitesWords } from "../lib/sites-words";

type SitesImportFormProps = {
  words: SitesWords;
  view: SitesImportView;
  onClose: () => void;
};

export function SitesImportForm({
  words,
  view,
  onClose,
}: SitesImportFormProps) {
  const copy = words.importPanel;
  const { file, refused, phase } = view.state;
  const name = file ? displayName(file.name) : "";
  const reading = phase === "reading";
  return (
    <>
      <Dropzone
        icon={uploadGlyph}
        prompt={copy.prompt}
        buttonLabel={copy.choose}
        inputLabel={copy.inputLabel}
        accept={ACCEPTED_SITES_FILES}
        onFiles={([chosen]) => chosen && view.choose(chosen)}
      >
        <span className="text-meta text-text-muted">{copy.rule}</span>
      </Dropzone>
      {file && !refused ? (
        <span className="text-secondary">
          {fillTemplate(copy.chosen, { file: name })}
        </span>
      ) : null}
      {refused ? (
        <span
          role="alert"
          className="flex items-center gap-1 text-meta text-critical"
        >
          <Icon glyph={circleAlertGlyph} />
          {refused === "too_large" ? copy.tooLarge : copy.wrongType}
        </span>
      ) : null}
      <span role="status" className="text-secondary text-text-muted">
        {reading ? fillTemplate(copy.reading, { file: name }) : null}
      </span>
      <div className="flex flex-wrap gap-2 max-tablet:flex-col">
        <Button
          kind="primary"
          loading={reading}
          disabled={!file || refused !== null}
          onClick={() => !reading && view.start()}
        >
          {copy.start}
        </Button>
        <Button kind="tertiary" disabled={reading} onClick={onClose}>
          {copy.cancel}
        </Button>
      </div>
    </>
  );
}
// J9's import form (J9 §4.4, §8): the Dropzone, the chosen file or its refusal, "Reading {file}…", then Import and Cancel.

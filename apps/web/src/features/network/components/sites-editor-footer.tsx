import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { circleAlertGlyph } from "@/components/ui/icons";

import type { SitesWords } from "../lib/sites-words";

type SitesEditorFooterProps = {
  words: SitesWords;
  busy: boolean;
  conflict: boolean;
  onSave: () => void;
  onCancel: () => void;
  onReload: () => void;
};

export function SitesEditorFooter(props: SitesEditorFooterProps) {
  const { words, busy } = props;
  const copy = words.editor;
  return (
    <div className="flex w-full flex-col gap-3">
      {props.conflict ? (
        <Banner role="alert" tone="critical" icon={circleAlertGlyph}>
          <span className="flex flex-wrap items-center gap-2">
            {copy.conflict}
            <Button kind="tertiary" size="sm" onClick={props.onReload}>
              {copy.reload}
            </Button>
          </span>
        </Banner>
      ) : null}
      <div className="flex gap-2 max-tablet:flex-col">
        <Button
          kind="primary"
          loading={busy}
          onClick={() => !busy && props.onSave()}
        >
          {copy.save}
        </Button>
        <Button kind="tertiary" disabled={busy} onClick={props.onCancel}>
          {copy.cancel}
        </Button>
      </div>
    </div>
  );
}
// The editor's foot (J9 §7, §8): the 412 banner with "Reload", then "Save changes" and "Cancel".

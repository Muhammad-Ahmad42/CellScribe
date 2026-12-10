import { ActionButton } from "@/components/ui/action-button";
import { Dropzone } from "@/components/ui/dropzone";
import { uploadGlyph } from "@/components/ui/icons";
import { Icon } from "@/components/ui/icon";

import { LICENCE_DROP_ID } from "../hooks/use-licence-install";
import type { LicenceWords } from "../lib/licence-words";
import { LICENCE_ACCEPT } from "../schemas/licence-file";

type LicenceDropProps = {
  words: LicenceWords["upload"];
  allowed: boolean;
  describedBy?: string;
  onFiles: (files: File[]) => void;
};

export function LicenceDrop(props: LicenceDropProps) {
  const { words, allowed, describedBy, onFiles } = props;
  if (allowed) {
    return (
      <Dropzone
        id={LICENCE_DROP_ID}
        aria-describedby={describedBy}
        icon={uploadGlyph}
        prompt={words.prompt}
        buttonLabel={words.choose}
        inputLabel={words.input}
        accept={LICENCE_ACCEPT}
        onFiles={onFiles}
        className="max-tablet:[&>div>span]:hidden"
      />
    );
  }
  return (
    <div
      id={LICENCE_DROP_ID}
      className="flex flex-col items-center gap-2 rounded-lg border-(length:--drop-edge) border-dashed border-border-control bg-surface-2 p-6 text-center"
    >
      <Icon glyph={uploadGlyph} size="xl" className="text-text-muted" />
      <ActionButton
        size="sm"
        allowed={false}
        reason={words.noManage}
        aria-describedby={describedBy}
      >
        {words.choose}
      </ActionButton>
    </div>
  );
}
// J19's file chooser (J19 §5, §7): E3's Dropzone for one file, or the same box with "Choose file" disabled and its reason.

"use client";

import { Dropzone } from "@/components/ui/dropzone";
import { uploadGlyph } from "@/components/ui/icons";

import { doc } from "../doc-styles";

type Props = { prompt: string; choose: string; note: string };

export function InputsDropzone({ prompt, choose, note }: Props) {
  return (
    <Dropzone
      icon={uploadGlyph}
      prompt={prompt}
      buttonLabel={choose}
      onFiles={() => undefined}
      className="p-(--doc-inputs-drop-padding)"
    >
      <span className={doc.note}>{note}</span>
    </Dropzone>
  );
}
// The Inputs board's dropzone: the kit's Dropzone with the board's words and padding.

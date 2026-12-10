"use client";

import { Dropzone } from "@/components/ui/dropzone";
import { uploadGlyph } from "@/components/ui/icons";

import { ACCEPTED_FILES } from "../lib/file-checks";
import type { UploadWords } from "../lib/upload-words";

type FileDropzoneProps = {
  id: string;
  words: UploadWords["drop"];
  onFiles: (files: File[]) => void;
};

export function FileDropzone({ id, words, onFiles }: FileDropzoneProps) {
  return (
    <Dropzone
      id={id}
      icon={uploadGlyph}
      prompt={words.prompt}
      buttonLabel={words.choose}
      inputLabel={words.input}
      accept={ACCEPTED_FILES}
      multiple
      onFiles={onFiles}
      className="max-tablet:[&>div]:flex-col"
    >
      <span className="text-meta text-text-muted">{words.note}</span>
    </Dropzone>
  );
}
// E3's Dropzone (E3 §2): the board's words, CSV and XLSX accepted, many files, and "Choose files" as the keyboard's way in.

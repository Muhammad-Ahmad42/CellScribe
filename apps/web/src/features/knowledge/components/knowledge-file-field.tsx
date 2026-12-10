"use client";

import { Field } from "@/components/ui/field";
import { Dropzone } from "@/components/ui/dropzone";
import { uploadGlyph } from "@/components/ui/icons";
import { Progress } from "@/components/ui/progress";
import { displayName, fillTemplate } from "@/lib/format";

import { KNOWLEDGE_ACCEPT } from "../lib/knowledge-files";
import { formatSize } from "../lib/knowledge-view";
import type { KnowledgeWords } from "../lib/knowledge-words";

type KnowledgeFileFieldProps = {
  words: KnowledgeWords["form"];
  file: File | null;
  error?: string;
  progress: number | null;
  onFile: (file: File) => void;
};

export function KnowledgeFileField(props: KnowledgeFileFieldProps) {
  const { words, file, error, progress, onFile } = props;
  const name = file ? displayName(file.name) : "";
  return (
    <Field
      label={words.fileLabel}
      help={words.fileHelp}
      error={error}
      className="tablet:col-span-2"
    >
      {(control) => (
        <Dropzone
          {...control}
          icon={uploadGlyph}
          prompt={words.filePrompt}
          buttonLabel={words.fileButton}
          inputLabel={words.fileLabel}
          accept={KNOWLEDGE_ACCEPT}
          onFiles={(files) => files[0] && onFile(files[0])}
        >
          {file ? (
            <span data-knowledge-file className="text-secondary wrap-anywhere">
              {fillTemplate(words.fileChosen, {
                name,
                size: formatSize(file.size),
              })}
            </span>
          ) : null}
          {progress !== null ? (
            <Progress
              className="w-full"
              value={progress}
              label={fillTemplate(words.uploading, { name })}
            />
          ) : null}
        </Dropzone>
      )}
    </Field>
  );
}
// D12's file field (D12 §5): the kit's Dropzone for the file, its name and size, and a Progress while it uploads.

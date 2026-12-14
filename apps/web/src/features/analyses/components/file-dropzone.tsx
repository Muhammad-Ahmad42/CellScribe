"use client";

import { useState } from "react";

import { Dropzone, type DropPoint } from "@/components/ui/dropzone";
import { uploadGlyph } from "@/components/ui/icons";

import { buttonCentre, useCourtBox } from "../hooks/use-court-box";
import { useShots } from "../hooks/use-shots";
import { ACCEPTED_FILES } from "../lib/file-checks";
import type { UploadWords } from "../lib/upload-words";
import type { UploadRow } from "../store/upload-rows";
import { UploadCourt } from "./upload-court";

type FileDropzoneProps = {
  id: string;
  rows: readonly UploadRow[];
  words: UploadWords["drop"];
  onFiles: (files: File[]) => void;
};

export function FileDropzone({ id, rows, words, onFiles }: FileDropzoneProps) {
  const { ref, box } = useCourtBox();
  const shots = useShots(rows, box);
  const [aim, setAim] = useState<DropPoint | null>(null);
  const take = (files: File[], point?: DropPoint) => {
    const from = point ?? buttonCentre(id);
    if (from) shots.expect(from.x);
    onFiles(files);
  };
  return (
    <Dropzone
      id={id}
      icon={uploadGlyph}
      prompt={words.prompt}
      buttonLabel={words.choose}
      inputLabel={words.input}
      accept={ACCEPTED_FILES}
      multiple
      onAim={setAim}
      onFiles={take}
      className="relative isolate min-h-court items-start pe-[40%] pb-court-floor text-start max-tablet:min-h-court-sm max-tablet:pe-6 max-tablet:pt-court-top max-tablet:[&>div]:flex-col max-tablet:[&>div]:items-start"
    >
      <span className="text-meta text-text-muted">{words.note}</span>
      <UploadCourt
        rows={rows}
        box={box}
        boxRef={ref}
        aim={aim}
        shots={shots}
        words={words}
      />
    </Dropzone>
  );
}
// E3's Dropzone as the court (E3 §2): the prompt and "Choose files" on the start side, the hoop on the end side, a ball for each file.

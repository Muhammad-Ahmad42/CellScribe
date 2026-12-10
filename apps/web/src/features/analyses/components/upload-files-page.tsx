"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { FailedInPlace } from "@/components/feedback/failed-in-place";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { useZoneClock } from "@/lib/reads";
import { useCan } from "@/lib/session";

import { useUploadPage } from "../hooks/use-upload-page";
import type { UploadWords } from "../lib/upload-words";
import { UploadFilesCard } from "./upload-files-card";
import { UploadFilesHeader } from "./upload-files-header";
import { UploadRulesCard } from "./upload-rules-card";

export type UploadFilesPageProps = {
  workspaceId: string;
  words: UploadWords;
  access: AccessWords;
};

export function UploadFilesPage({
  workspaceId,
  words,
  access,
}: UploadFilesPageProps) {
  const page = useUploadPage(workspaceId, words);
  const { zone } = useZoneClock(workspaceId);
  const formats = useCan("sources.read");
  if (page.denied) {
    return (
      <FailedInPlace
        workspaceId={workspaceId}
        page={words.title}
        error={page.denied}
        access={access}
      />
    );
  }
  return (
    <>
      <UploadFilesHeader
        workspaceId={workspaceId}
        from={page.from}
        words={words}
      />
      <div className="flex flex-wrap items-start gap-page-region">
        <UploadFilesCard
          page={page}
          workspaceId={workspaceId}
          zone={zone}
          words={words}
        />
        <UploadRulesCard
          workspaceId={workspaceId}
          words={words.side}
          canOpenFormats={formats}
        />
      </div>
      <VisuallyHidden role="status">{page.status}</VisuallyHidden>
    </>
  );
}
// E3 Upload files (E3 §4, §8): the header, the files card beside what CellScribe checks, its status line, or A8 in place on a 403.

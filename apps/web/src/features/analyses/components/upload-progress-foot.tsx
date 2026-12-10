import Link from "next/link";

import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";

import type { UploadPanelWords } from "../lib/upload-words";

type UploadProgressFootProps = {
  workspaceId: string;
  words: UploadPanelWords;
  finished: boolean;
  onUploads: boolean;
  onClear: () => void;
};

export function UploadProgressFoot({
  workspaceId,
  words,
  finished,
  onUploads,
  onClear,
}: UploadProgressFootProps) {
  return (
    <>
      <span className="text-meta text-text-muted">{words.limits}</span>
      <span className="ms-auto flex flex-wrap gap-2">
        {finished ? (
          <Button kind="tertiary" size="sm" onClick={onClear}>
            {words.clear}
          </Button>
        ) : null}
        {onUploads ? null : (
          <Button asChild kind="tertiary" size="sm">
            <Link href={hrefFor("analyses.uploads", { workspaceId })}>
              {words.open}
            </Link>
          </Button>
        )}
      </span>
    </>
  );
}
// O11's foot (O11 §4): the P63 limits, "Clear finished" once a row has finished, and "Open Upload files" when E3 is not on screen.

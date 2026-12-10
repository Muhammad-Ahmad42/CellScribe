import Link from "next/link";

import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";
import { Gate } from "@/lib/permissions";

import type { FileFormatsWords } from "../lib/file-formats-words";
import type { SourceTab } from "../schemas/column-map-schema";

type ColumnMappingEmptyProps = {
  workspaceId: string;
  tab: SourceTab;
  words: FileFormatsWords["empty"];
};

export function ColumnMappingEmpty({
  workspaceId,
  tab,
  words,
}: ColumnMappingEmptyProps) {
  const href = hrefFor("analyses.uploads", { workspaceId });
  return (
    <div className="flex flex-col items-start gap-2 px-card-inline py-card-block">
      <h2 className="text-card-heading">{words.title}</h2>
      <p className="text-secondary text-text-muted">{words.line}</p>
      {tab.kind === "upload" ? (
        <Gate capability="files.upload">
          <Button asChild size="sm">
            <Link href={href}>{words.upload}</Link>
          </Button>
        </Gate>
      ) : null}
    </div>
  );
}
// J8's empty source (J8 §8): no file from it yet, and for uploads the small "Upload files" that opens E3.

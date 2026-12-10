"use client";

import { Dropzone } from "@/components/ui/dropzone";
import { uploadGlyph } from "@/components/ui/icons";
import { useCan } from "@/lib/session";

import { useSiteUpload } from "../hooks/use-site-upload";
import { ACCEPTED_SITE_FILES } from "../lib/data-sources-file-checks";
import type { DataSourcesWords } from "../lib/data-sources-words";
import { DataSourcesSiteRow } from "./data-sources-site-row";

type SiteUploadProps = {
  workspaceId: string;
  words: DataSourcesWords;
  announce: (message: string) => void;
  onImported: () => void;
};

export function DataSourcesSiteUpload(props: SiteUploadProps) {
  const { words } = props;
  const allowed = useCan("cells.manage");
  const upload = useSiteUpload(props);
  const sites = words.sites;
  if (!allowed) {
    return <p className="text-secondary text-text-muted">{sites.onlyAdmins}</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      <Dropzone
        icon={uploadGlyph}
        prompt={sites.prompt}
        buttonLabel={sites.choose}
        inputLabel={sites.inputLabel}
        accept={ACCEPTED_SITE_FILES}
        onFiles={([file]) => {
          if (file) upload.start(file);
        }}
      >
        <span className="text-meta text-text-muted">{sites.rule}</span>
      </Dropzone>
      {upload.row ? (
        <DataSourcesSiteRow
          row={upload.row}
          words={words}
          onStop={upload.stop}
          onRetry={upload.retry}
        />
      ) : null}
    </div>
  );
}
// The site upload (J7 §7): E3's Dropzone with "Choose a file" for CSV or XLSX, then the file's row; a line for roles without cells.manage.

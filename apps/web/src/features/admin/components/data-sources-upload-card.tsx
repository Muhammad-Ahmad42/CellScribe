"use client";

import { uploadGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import { DataSourcesCard } from "./data-sources-card";
import { DataSourcesFileRows } from "./data-sources-file-rows";
import { DataSourcesGatedLink } from "./data-sources-gated-link";
import type { SourceCardProps } from "./data-sources-mailbox-card";
import { DataSourcesStateBlock } from "./data-sources-state-block";
import { DataSourcesTestButton } from "./data-sources-test-button";

export function DataSourcesUploadCard(props: SourceCardProps) {
  const { workspaceId, source, words, handlers } = props;
  const upload = useCan("files.upload");
  const href = hrefFor("analyses.uploads", { workspaceId });
  const actions = (
    <>
      <DataSourcesTestButton
        source={source}
        words={words}
        onTest={handlers.test}
      />
      <DataSourcesGatedLink
        allowed={upload}
        href={href}
        label={words.uploads.uploadFiles}
        reason={words.linkWithheld}
      />
    </>
  );
  return (
    <DataSourcesCard
      icon={uploadGlyph}
      label={words.uploads.label}
      title={words.uploads.title}
      line={words.uploads.line}
      state={<DataSourcesStateBlock {...props} />}
      actions={actions}
    >
      <dl>
        <DataSourcesFileRows {...props} />
      </dl>
    </DataSourcesCard>
  );
}
// The uploads card (J7 §4, §8): its state, Test and "Upload files" to E3, then its "Last file" and "Last test" rows.

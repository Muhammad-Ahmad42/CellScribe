import { Icon } from "@/components/ui/icon";
import { circleXGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { UploadSummary } from "../lib/upload-summary";
import type { UploadPanelWords } from "../lib/upload-words";

type UploadProgressSummaryProps = {
  summary: UploadSummary;
  words: UploadPanelWords;
};

export function UploadProgressSummary({
  summary,
  words,
}: UploadProgressSummaryProps) {
  const { done, count, loaded, failed, refused } = summary;
  if (!summary.finished) {
    return <>{fillTemplate(words.uploading, { done, count })}</>;
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1">
      {fillTemplate(words.loaded, { loaded, count })}
      {failed > 0 ? (
        <span className="inline-flex items-center gap-1">
          {words.separator}
          <Icon glyph={circleXGlyph} size="sm" className="text-critical" />
          {fillTemplate(words.failed, { count: failed })}
        </span>
      ) : null}
      {refused > 0 ? (
        <span className="inline-flex items-center gap-1">
          {words.separator}
          <Icon glyph={triangleAlertGlyph} size="sm" className="text-warning" />
          {fillTemplate(words.refused, { count: refused })}
        </span>
      ) : null}
    </span>
  );
}
// O11's summary (O11 §8): "Uploading 1 of 3", or the files loaded with those failed and refused, each count with its icon and word.

import { Banner } from "@/components/ui/banner";
import {
  clockGlyph,
  infoGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";

import { dayText, dayInZone, fillWords, timeText } from "../lib/format-figures";
import type { IssuePreviewWords } from "../lib/issue-preview-words";
import type { Issue } from "../lib/worklist-types";

type IssuePreviewBannersProps = {
  issue: Issue;
  zone: string;
  words: IssuePreviewWords;
};

export function IssuePreviewBanners(props: IssuePreviewBannersProps) {
  const { issue, zone, words } = props;
  const { own } = words;
  const { partial, stale } = issue;
  return (
    <>
      {issue.run.state === "superseded" ? (
        <Banner tone="info" compact icon={infoGlyph}>
          <strong className="font-semibold">{own.superseded}</strong>
        </Banner>
      ) : null}
      {partial ? (
        <Banner tone="warning" compact icon={triangleAlertGlyph}>
          <strong className="font-semibold">{own.partialLead}</strong>{" "}
          {fillWords(own.partialLine, {
            loaded: partial.files_loaded,
            expected: partial.files_expected,
            day: dayText(issue.day),
          })}
        </Banner>
      ) : null}
      {stale ? (
        <Banner tone="warning" compact icon={clockGlyph}>
          <strong className="font-semibold">{own.staleLead}</strong>{" "}
          {fillWords(own.staleLine, {
            date: dayInZone(stale.last_file_at, zone),
            time: timeText(stale.last_file_at, zone),
          })}
        </Banner>
      ) : null}
    </>
  );
}
// O16's compact banners under the head (O16 §8): superseded, partial data and stale data, each with its bold lead.

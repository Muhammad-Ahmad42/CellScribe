import { textGroups } from "../lib/text-groups";
import type { Segment, TextBlock } from "../schemas/reply-schema";

const run = (segments: readonly Segment[]) =>
  segments
    .map((segment) => {
      if ("text" in segment) return segment.text;
      return segment.figure.check === "held" ? "" : segment.figure.text;
    })
    .join("");

type ComplaintDraftTextProps = { blocks: readonly TextBlock[] };

export function ComplaintDraftText({ blocks }: ComplaintDraftTextProps) {
  return (
    <div className="flex flex-col gap-3 text-prose wide:max-w-running-text">
      {textGroups(blocks).map(({ paragraph, list }, index) => (
        <div key={index} className="flex flex-col gap-stack-tight">
          {paragraph ? (
            <p className="whitespace-pre-line">{run(paragraph.segments)}</p>
          ) : null}
          {list ? (
            <ul className="flex list-disc flex-col gap-1 ps-list-indent">
              {list.items.map((item, at) => (
                <li key={at}>{run(item)}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ))}
    </div>
  );
}
// The draft's text (F8 §2): every block in its order with its figures as plain text, since F8 draws no link to their rows.

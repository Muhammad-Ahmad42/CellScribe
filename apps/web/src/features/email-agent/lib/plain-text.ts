import type { Segment, TextBlock } from "../schemas/reply-schema";

const run = (segments: readonly Segment[]) =>
  segments
    .map((segment) =>
      "text" in segment
        ? segment.text
        : segment.figure.check === "held"
          ? ""
          : segment.figure.text,
    )
    .join("");

export function plainTextOf(blocks: readonly TextBlock[]): string {
  return blocks
    .map((block) =>
      block.kind === "paragraph"
        ? run(block.segments)
        : block.items.map((item) => `- ${run(item)}`).join("\n"),
    )
    .join("\n\n");
}
// The reply's text as the editor shows it (F5 §4.3): paragraphs apart by a blank line, list items as dashes, held figures left out.

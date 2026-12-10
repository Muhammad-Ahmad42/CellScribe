import type { TextBlock } from "../schemas/reply-schema";

type Paragraph = Extract<TextBlock, { kind: "paragraph" }>;
type List = Extract<TextBlock, { kind: "list" }>;

export interface TextGroup {
  paragraph: Paragraph | null;
  list: List | null;
}

export function textGroups(blocks: readonly TextBlock[]): TextGroup[] {
  const groups: TextGroup[] = [];
  for (const block of blocks) {
    if (block.kind === "paragraph") {
      groups.push({ paragraph: block, list: null });
      continue;
    }
    const last = groups.at(-1);
    if (last?.paragraph && !last.list) last.list = block;
    else groups.push({ paragraph: null, list: block });
  }
  return groups;
}
// The reply's blocks in their order (F5 §4.1): a list joins the paragraph just before it, and any other list stands alone; none is dropped.

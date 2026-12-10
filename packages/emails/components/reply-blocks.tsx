import { Heading, Link, Text } from "react-email";
import { FactTable, type FactRow } from "./fact-table.tsx";

export type ReplyBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "heading"; text: string }
  | { kind: "list"; items: readonly string[] }
  | { kind: "facts"; rows: readonly FactRow[] }
  | { kind: "link"; label: string; href: string };

export interface ReplyBlocksProps {
  blocks: readonly ReplyBlock[];
}

function renderBlock(block: ReplyBlock, index: number) {
  switch (block.kind) {
    case "paragraph":
      return <Text key={index} className="m-0 mt-4 text-prose text-text">{block.text}</Text>;
    case "heading":
      return <Heading key={index} as="h2" className="m-0 mt-4 text-section-heading text-text">{block.text}</Heading>;
    case "list":
      return (
        <ul key={index} className="m-0 mt-4 ps-6 text-prose text-text">
          {block.items.map((item) => <li key={item}>{item}</li>)}
        </ul>
      );
    case "facts":
      return <FactTable key={index} rows={block.rows} />;
    case "link":
      return (
        <Text key={index} className="m-0 mt-4 text-prose">
          <Link href={block.href} className="text-primary-text underline">{block.label}</Link>
        </Text>
      );
  }
}

export function ReplyBlocks({ blocks }: ReplyBlocksProps) {
  return <>{blocks.map(renderBlock)}</>;
}

function blockText(block: ReplyBlock): string {
  switch (block.kind) {
    case "paragraph":
    case "heading":
      return block.text;
    case "list":
      return block.items.map((item) => `- ${item}`).join("\n");
    case "facts":
      return block.rows.map((row) => `${row.label}: ${row.value}`).join("\n");
    case "link":
      return `${block.label}\n${block.href}`;
  }
}

export function replyBlocksText(blocks: readonly ReplyBlock[]): string {
  return blocks.map(blockText).join("\n\n");
}
// A reply draft's typed blocks, drawn as escaped HTML by React and as plain text with the same words.

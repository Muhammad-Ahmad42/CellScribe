import { replyBlocksText, type ReplyBlock } from "../components/reply-blocks.tsx";

export type DraftBlock = Extract<ReplyBlock, { kind: "paragraph" | "heading" | "list" }>;

export const SIGNATURE_DELIMITER = "-- ";

const OUTSIDE_LINK = /\b(?:https?:\/\/|www\.)\S+/gi;
const DRAFT_KINDS = new Set(["paragraph", "heading", "list"]);

function stripLinks(text: string): string {
  return text.replace(OUTSIDE_LINK, "").replace(/[ \t]{2,}/g, " ").replace(/ *\n */g, "\n").trim();
}

function isDraftBlock(block: ReplyBlock): block is DraftBlock {
  return DRAFT_KINDS.has(block.kind);
}

export function cleanDraft(blocks: readonly ReplyBlock[]): DraftBlock[] {
  return blocks.filter(isDraftBlock).map((block) => (block.kind === "list" ? { ...block, items: block.items.map(stripLinks) } : { ...block, text: stripLinks(block.text) }));
}

export function draftText(blocks: readonly DraftBlock[]): string {
  return blocks.map((block, index) => `${index === 0 ? "" : blocks[index - 1]?.kind === "heading" ? "\n" : "\n\n"}${replyBlocksText([block])}`).join("");
}

export function replySubject(subject: string): string {
  const trimmed = subject.trim();
  return /^re:/i.test(trimmed) ? trimmed : `Re: ${trimmed}`;
}

export interface ThreadSignature {
  sentBy: string;
  why: string;
  zoneLine?: string;
}

export function threadText(sections: readonly string[], signature: ThreadSignature | null): string {
  const body = sections.filter((section) => section !== "").join("\n\n");
  if (signature === null) return body;
  const zone = signature.zoneLine === undefined ? "" : `\n\n${signature.zoneLine}`;
  return `${body}${zone}\n\n${SIGNATURE_DELIMITER}\n${signature.sentBy}\n${signature.why}`;
}
// The thread form's text part for M6 and M7: draft blocks without outside links, "Re: " once, and the "-- " signature.

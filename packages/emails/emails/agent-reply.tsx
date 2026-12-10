import { email } from "@cellscribe/tokens/email";
import { Heading, Img, Link, Section, Text } from "react-email";
import { EmailFooter } from "../components/email-footer.tsx";
import { EmailShell } from "../components/email-shell.tsx";
import { ReplyBlocks } from "../components/reply-blocks.tsx";
import { agentReplyFixtures } from "../fixtures/agent-reply.ts";
import { agentReplyPieces, agentReplySignature, agentReplySubject, agentReplyText, type ReplyLine, type ReplyPiece } from "../src/agent-reply-copy.ts";
import type { AgentReplyProps } from "../src/agent-reply-types.ts";
import type { EmailTemplate } from "../src/render-email.tsx";

export type { AgentReplyProps, AnalysisReply, KpiReport, ReplyAttachment, ReplyWhy, TopIssue } from "../src/agent-reply-types.ts";

const lineClass = "m-0 text-prose text-text break-words";

function renderLine(line: ReplyLine, index: number) {
  if ("text" in line) return <Text key={index} className={lineClass}>{line.text}</Text>;
  return (
    <Text key={index} className={lineClass}>
      {`${line.label} `}
      <Link href={line.href} className="text-text underline break-all">{line.href}</Link>
      {line.after === "" ? null : ` ${line.after}`}
    </Text>
  );
}

function renderPiece(piece: ReplyPiece, index: number) {
  switch (piece.kind) {
    case "draft":
      return <Section key={index} className="whitespace-pre-line"><ReplyBlocks blocks={piece.blocks} /></Section>;
    case "heading":
      return <Heading key={index} as="h2" className="m-0 mt-4 text-prose font-semibold text-text">{piece.text}</Heading>;
    case "ordered":
      return (
        <ol key={index} className="m-0 mt-4 ps-6 text-prose text-text">
          {piece.items.map((item, position) => <li key={position} className="break-words">{item}</li>)}
        </ol>
      );
    case "lines":
      return <Section key={index} className="mt-4">{piece.lines.map(renderLine)}</Section>;
    case "chart":
      return (
        <Section key={index} className="mt-4">
          <Img src={`cid:${piece.contentId}`} alt={piece.alt} width={email.width} className="block h-auto max-w-full" />
          <Text className={`${lineClass} mt-2`}>{piece.caption}</Text>
        </Section>
      );
  }
}

export function AgentReplyEmail(props: AgentReplyProps) {
  const signature = agentReplySignature(props);
  return (
    <EmailShell variant="thread" title={agentReplySubject(props)}>
      {agentReplyPieces(props).map(renderPiece)}
      {signature === null ? null : <EmailFooter variant="thread" sentBy={signature.sentBy} why={signature.why} />}
    </EmailShell>
  );
}

AgentReplyEmail.PreviewProps = agentReplyFixtures.dailyReport;

export const agentReplyTemplate: EmailTemplate<AgentReplyProps> = {
  Component: AgentReplyEmail,
  subject: agentReplySubject,
  preheader: () => undefined,
  text: agentReplyText,
};

export default AgentReplyEmail;
// M6 agent reply email: the thread-form answer in the sender's thread, drawn from code's lines and the draft's escaped blocks.

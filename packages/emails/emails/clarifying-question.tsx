import { Link, Text } from "react-email";
import { EmailFooter } from "../components/email-footer.tsx";
import { EmailShell } from "../components/email-shell.tsx";
import { ReplyBlocks } from "../components/reply-blocks.tsx";
import { clarifyingQuestionFixtures } from "../fixtures/clarifying-question.ts";
import { formatDateTime, utcOffset } from "../src/format.ts";
import { fill, messages } from "../src/messages.ts";
import type { EmailTemplate } from "../src/render-email.tsx";
import { replySubject, threadText, type DraftBlock, type ThreadSignature } from "../src/thread-text.ts";

export type EmailType = keyof typeof messages.clarifyingQuestion.types;

export interface ClarifyingQuestionProps {
  workspaceId: string;
  workspace: { name: string; timeZone: string };
  originalSubject: string;
  receivedAt: string;
  deadline: string | null;
  leadingType: EmailType;
  secondType: EmailType | null;
  link: string | null;
}

const copy = messages.clarifyingQuestion;

function question(props: ClarifyingQuestionProps): string {
  const workspace = props.workspace.name;
  const leading = copy.types[props.leadingType];
  const action = fill(leading.action, { workspace });
  if (props.secondType === null) return fill(copy.oneType, { action, followUp: leading.followUp });
  return fill(copy.twoTypes, { actionA: action, actionB: fill(copy.types[props.secondType].action, { workspace }) });
}

export function clarifyingQuestionCopy(props: ClarifyingQuestionProps) {
  const { name: workspace, timeZone } = props.workspace;
  const answer = props.deadline === null ? fill(copy.answerNoDeadline, { workspace }) : fill(copy.answer, { workspace, deadline: formatDateTime(props.deadline, timeZone) });
  const paragraphs: DraftBlock[] = [fill(copy.opening, { received: formatDateTime(props.receivedAt, timeZone) }), question(props), answer].map((text) => ({ kind: "paragraph", text }));
  const signature: ThreadSignature = {
    zoneLine: fill(messages.frame.timesIn, { zone: timeZone, offset: utcOffset(props.receivedAt, timeZone) }),
    sentBy: fill(messages.frame.sentByFor, { workspace }),
    why: copy.why,
  };
  return { subject: replySubject(props.originalSubject), paragraphs, signature };
}

export function clarifyingQuestionText(props: ClarifyingQuestionProps): string {
  const { paragraphs, signature } = clarifyingQuestionCopy(props);
  const link = props.link === null ? [] : [`${copy.linkLabel} ${props.link}`];
  return threadText([...paragraphs.map((block) => (block.kind === "list" ? "" : block.text)), ...link], signature);
}

export function ClarifyingQuestionEmail(props: ClarifyingQuestionProps) {
  const { subject, paragraphs, signature } = clarifyingQuestionCopy(props);
  return (
    <EmailShell variant="thread" title={subject}>
      <ReplyBlocks blocks={paragraphs} />
      {props.link === null ? null : (
        <Text className="m-0 mt-4 text-prose text-text break-words">
          {`${copy.linkLabel} `}
          <Link href={props.link} className="text-text underline break-all">{props.link}</Link>
        </Text>
      )}
      <EmailFooter variant="thread" zoneLine={signature.zoneLine} sentBy={signature.sentBy} why={signature.why} />
    </EmailShell>
  );
}

ClarifyingQuestionEmail.PreviewProps = clarifyingQuestionFixtures.northCluster;

export const clarifyingQuestionTemplate: EmailTemplate<ClarifyingQuestionProps> = {
  Component: ClarifyingQuestionEmail,
  subject: (props) => clarifyingQuestionCopy(props).subject,
  preheader: () => undefined,
  text: clarifyingQuestionText,
};

export default ClarifyingQuestionEmail;
// M7 clarifying question email: one fixed-word question in the sender's thread, with the deadline, zone line and signature.

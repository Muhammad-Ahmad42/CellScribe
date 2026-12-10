import { Heading, Text } from "react-email";
import { DigestList, type DigestItem } from "../components/digest-list.tsx";
import { EmailButton } from "../components/email-button.tsx";
import { EmailFooter } from "../components/email-footer.tsx";
import { EmailHeader } from "../components/email-header.tsx";
import { EmailShell } from "../components/email-shell.tsx";
import { FactTable } from "../components/fact-table.tsx";
import { approvalRequestFixtures } from "../fixtures/approval-request.ts";
import {
  approvalCopy,
  approvalTypeCopy,
  checkText,
  itemFacts,
  timeOnly,
  whyLine,
  zoneLine,
  type ApprovalItem,
  type ApprovalRequestEmailProps,
} from "../src/approval-request-copy.ts";
import { fill, messages } from "../src/messages.ts";
import type { EmailTemplate } from "../src/render-email.tsx";

export type { ApprovalItem, ApprovalItemType, ApprovalReason, ApprovalRequestEmailProps } from "../src/approval-request-copy.ts";

const copy = messages.approvalRequest;
const frame = messages.frame;
const DIGEST_LIMIT = 20;

function digestItem(item: ApprovalItem, zone: string): DigestItem {
  const typeCopy = approvalTypeCopy[item.type];
  const rows = [{ label: copy.labels.waitingSince, value: timeOnly(item.requestedAt, zone) }];
  if (item.check !== null) rows.unshift({ label: copy.labels.numberCheck, value: checkText(item.check) });
  return { id: item.id, heading: `${typeCopy.word} · ${item.label}`, rows, link: { label: typeCopy.action, href: item.link } };
}

function renderSingle(props: ApprovalRequestEmailProps, item: ApprovalItem) {
  return (
    <>
      <Text className="m-0 mt-4 text-prose text-text">{copy.decide}</Text>
      <FactTable rows={itemFacts(item, props.workspace.timeZone)} zoneLine={zoneLine(props)} />
      <EmailButton href={item.link} label={approvalTypeCopy[item.type].action} copyLinkLabel={frame.copyLink} />
    </>
  );
}

function renderDigest(props: ApprovalRequestEmailProps) {
  const zone = props.workspace.timeZone;
  const shown = props.items.slice(0, DIGEST_LIMIT).map((item) => digestItem(item, zone));
  const more = props.items.length - shown.length;
  return (
    <>
      <DigestList items={shown} />
      {more > 0 ? <Text className="m-0 mt-4 text-secondary text-text-muted">{fill(copy.digest.more, { count: more })}</Text> : null}
      <Text data-text-line="true" className="m-0 mt-4 text-meta text-text-muted">
        {zoneLine(props)}
      </Text>
      <EmailButton href={props.approvalsLink} label={copy.digest.action} copyLinkLabel={frame.copyLink} />
    </>
  );
}

export function ApprovalRequestEmail(props: ApprovalRequestEmailProps) {
  const text = approvalCopy(props);
  const [single] = props.items.length === 1 ? props.items : [];
  const preferences = { text: frame.preferences, linkLabel: frame.preferencesLink, href: props.preferencesLink };
  return (
    <EmailShell variant="standard" title={text.subject} preheader={text.preheader}>
      <EmailHeader variant="workspace" name={props.brand.name} hasLogo={props.brand.hasLogo} />
      <Heading as="h1" className="m-0 mt-2 text-page-title text-text break-words">
        {text.heading}
      </Heading>
      <Text className="m-0 mt-4 text-prose text-text break-words">{text.paragraph}</Text>
      {single === undefined ? renderDigest(props) : renderSingle(props, single)}
      <EmailFooter
        variant="standard"
        why={whyLine(props)}
        scopeLine={fill(frame.workspaceLine, { name: props.workspace.name })}
        preferences={preferences}
        repliesLine={frame.repliesNotRead}
        sentBy={frame.sentBy}
      />
    </EmailShell>
  );
}

ApprovalRequestEmail.PreviewProps = approvalRequestFixtures.noteNr04122;

export const approvalRequestTemplate: EmailTemplate<ApprovalRequestEmailProps> = {
  Component: ApprovalRequestEmail,
  subject: (props) => approvalCopy(props).subject,
  preheader: (props) => approvalCopy(props).preheader,
};

export default ApprovalRequestEmail;
// M8 approval request: one item waiting, a reminder or a digest, with its facts and the link to the page where it is decided.

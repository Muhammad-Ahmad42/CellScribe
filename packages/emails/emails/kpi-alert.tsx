import { Heading, Text } from "react-email";
import { EmailButton } from "../components/email-button.tsx";
import { EmailFooter, type FooterPreferences } from "../components/email-footer.tsx";
import { EmailHeader } from "../components/email-header.tsx";
import { EmailNotice } from "../components/email-notice.tsx";
import { EmailShell } from "../components/email-shell.tsx";
import { FactTable } from "../components/fact-table.tsx";
import { kpiAlertFixtures } from "../fixtures/kpi-alert.ts";
import { formatDate, formatDateTime, utcOffset } from "../src/format.ts";
import { fill, messages } from "../src/messages.ts";
import type { EmailTemplate } from "../src/render-email.tsx";

export type KpiAlertDirection = "below" | "above";
export type KpiAlertLink = "analysis" | "worklist";

export interface KpiAlertEmailProps {
  direction: KpiAlertDirection;
  partial: { filesLoaded: number; filesExpected: number } | null;
  link: KpiAlertLink;
  branding: { displayName: string; hasLogo: boolean };
  workspace: { id: string; name: string; timeZone: string };
  group: { name: string; cellCount: number };
  kpi: { name: string; inSentence: string; unit: string; decimals: number };
  threshold: number;
  day: string;
  value: number;
  checkedAt: string;
  listName: string;
  href: string;
  preferencesHref: string | null;
}

const copy = messages.kpiAlert;
const frame = messages.frame;

function withUnit(figure: string, unit: string): string {
  return unit === "%" ? `${figure}%` : `${figure} ${unit}`;
}

function dayLong(day: string): string {
  return formatDate(`${day}T12:00:00Z`, "UTC");
}

function dayShort(day: string): string {
  return dayLong(day).split(" ").slice(0, 2).join(" ");
}

function preheaderFor(props: KpiAlertEmailProps, action: string): string {
  const day = dayShort(props.day);
  if (props.partial === null) return fill(copy.preheader, { day, action });
  return fill(copy.preheaderPartial, { loaded: props.partial.filesLoaded, expected: props.partial.filesExpected, action });
}

export function kpiAlertCopy(props: KpiAlertEmailProps) {
  const set = copy[props.direction];
  const zone = props.workspace.timeZone;
  const action = props.link === "worklist" ? copy.openWorklist : copy.openAnalysis;
  const values = {
    group: props.group.name,
    kpi: props.kpi.name,
    kpiInSentence: props.kpi.inSentence,
    value: withUnit(props.value.toFixed(props.kpi.decimals), props.kpi.unit),
    limit: withUnit(String(Number(props.threshold.toFixed(2))), props.kpi.unit),
    direction: set.word,
    date: dayLong(props.day),
  };
  return {
    subject: fill(copy.subject, values),
    preheader: preheaderFor(props, action),
    heading: fill(set.heading, values),
    paragraph: fill(copy.paragraph, values),
    values,
    limitValue: fill(set.limit, values),
    repeat: fill(set.repeat, values),
    checked: formatDateTime(props.checkedAt, zone),
    zoneLine: fill(frame.timesIn, { zone, offset: utcOffset(props.checkedAt, zone) }),
    action,
  };
}

function footerFor(props: KpiAlertEmailProps): { why: string; scope: string; preferences?: FooterPreferences; stop?: string } {
  const why = fill(copy.why, { list: props.listName, workspace: props.workspace.name });
  const scope = fill(frame.workspaceLine, { name: props.workspace.name });
  if (props.preferencesHref === null) return { why, scope, stop: fill(copy.notMember, { workspace: props.workspace.name }) };
  return { why, scope, preferences: { text: frame.preferences, linkLabel: frame.preferencesLink, href: props.preferencesHref } };
}

function renderPartialNotice({ partial, day }: KpiAlertEmailProps) {
  if (partial === null) return null;
  const body = fill(copy.noticeBody, { loaded: partial.filesLoaded, expected: partial.filesExpected, day: dayShort(day) });
  return <EmailNotice tone="warning" word={copy.noticeWord} lead={copy.noticeLead} body={body} />;
}

export function KpiAlertEmail(props: KpiAlertEmailProps) {
  const text = kpiAlertCopy(props);
  const footer = footerFor(props);
  const facts = [
    { label: copy.groupLabel, value: fill(copy.groupValue, { group: props.group.name, cells: props.group.cellCount }) },
    { label: copy.kpiLabel, value: props.kpi.name },
    { label: fill(copy.valueLabel, { date: text.values.date }), value: text.values.value },
    { label: copy.limitLabel, value: text.limitValue },
    { label: copy.checkedLabel, value: text.checked },
  ];
  return (
    <EmailShell variant="standard" title={text.subject} preheader={text.preheader}>
      <EmailHeader variant="workspace" name={props.branding.displayName} hasLogo={props.branding.hasLogo} />
      <Heading as="h1" className="m-0 mt-2 text-page-title text-text break-words">
        {text.heading}
      </Heading>
      <Text className="m-0 mt-4 text-prose text-text break-words">{text.paragraph}</Text>
      {renderPartialNotice(props)}
      <FactTable rows={facts} numeric zoneLine={text.zoneLine} />
      <EmailButton href={props.href} label={text.action} copyLinkLabel={frame.copyLink} />
      <Text className="m-0 mt-6 text-meta text-text-muted break-words">{text.repeat}</Text>
      <EmailFooter
        variant="standard"
        why={footer.why}
        scopeLine={footer.scope}
        preferences={footer.preferences}
        stopLine={footer.stop}
        repliesLine={frame.repliesNotRead}
        sentBy={frame.sentBy}
      />
    </EmailShell>
  );
}

KpiAlertEmail.PreviewProps = kpiAlertFixtures.below;

export const kpiAlertTemplate: EmailTemplate<KpiAlertEmailProps> = {
  Component: KpiAlertEmail,
  subject: (props) => kpiAlertCopy(props).subject,
  preheader: (props) => kpiAlertCopy(props).preheader,
};

export default KpiAlertEmail;
// M5 KPI alert email: a group's KPI crossed its rule's limit, with the value, the day, the link and the repeat rule.

import { Link, Section, Text } from "react-email";

export interface FooterPreferences {
  text: string;
  linkLabel: string;
  href: string;
}

export type EmailFooterProps =
  | { variant: "standard"; why: string; scopeLine?: string; preferences?: FooterPreferences; stopLine?: string; repliesLine: string; sentBy: string }
  | { variant: "thread"; why: string; sentBy: string; zoneLine?: string };

const lineClass = "m-0 text-meta text-text-muted";

function renderPreferences({ text, linkLabel, href }: FooterPreferences) {
  const [before = "", after = ""] = text.split("{link}");
  return (
    <Text data-text-line="true" className={lineClass}>
      {before}
      <Link href={href} data-text-prefs="true" className="text-primary-text underline">
        {linkLabel}
      </Link>
      {after === "" ? null : <span data-text-skip="true">{after}</span>}
    </Text>
  );
}

function renderLine(text: string | undefined) {
  if (text === undefined) return null;
  return (
    <Text data-text-line="true" className={lineClass}>
      {text}
    </Text>
  );
}

export function EmailFooter(props: EmailFooterProps) {
  if (props.variant === "thread") {
    return (
      <Section data-text-block="true" className="mt-6">
        {renderLine(props.zoneLine)}
        {renderLine("-- ")}
        {renderLine(props.sentBy)}
        {renderLine(props.why)}
      </Section>
    );
  }
  return (
    <Section data-text-block="true" className="mt-6 border-0 border-t border-solid border-border pt-4">
      {renderLine(props.why)}
      {renderLine(props.scopeLine)}
      {props.preferences === undefined ? renderLine(props.stopLine) : renderPreferences(props.preferences)}
      {renderLine(props.repliesLine)}
      {renderLine(props.sentBy)}
    </Section>
  );
}
// The email footer: why, the workspace, preferences or a non-member's stop line, replies, sender; the thread form ends with a signature.

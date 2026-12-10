import { Section, Text } from "react-email";

export interface EmailNoticeProps {
  tone: "warning" | "critical";
  word: string;
  lead: string;
  body: string;
}

const toneClass = {
  warning: "border-warning bg-warning-soft",
  critical: "border-critical bg-critical-soft",
} as const;

const wordClass = { warning: "text-warning", critical: "text-critical" } as const;

export function EmailNotice({ tone, word, lead, body }: EmailNoticeProps) {
  return (
    <Section className={`mt-4 rounded-md border border-solid px-4 py-3 ${toneClass[tone]}`}>
      <Text className="m-0 text-prose text-text">
        <strong className={wordClass[tone]}>{word}:</strong> <strong>{lead}</strong> {body}
      </Text>
    </Section>
  );
}
// A warning or critical notice: the status word written, a bold lead and one sentence.

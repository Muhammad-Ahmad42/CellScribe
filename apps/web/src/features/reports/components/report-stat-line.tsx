const LINE = "text-secondary tabular-nums";
const TONES = {
  critical: "font-medium whitespace-nowrap text-critical",
  warning: "font-medium whitespace-nowrap text-warning",
  muted: "whitespace-nowrap text-text-muted",
  plain: "whitespace-nowrap",
} as const;

export type StatPart = { text: string; tone: keyof typeof TONES };

export function ReportStatLine({
  parts,
  none,
}: {
  parts: StatPart[];
  none: string;
}) {
  if (parts.length === 0) {
    return <span className={`${LINE} ${TONES.muted}`}>{none}</span>;
  }
  return (
    <span className={LINE}>
      {parts.map((part, index) => (
        <span key={part.text}>
          {index > 0 ? " · " : null}
          <span className={TONES[part.tone]}>{part.text}</span>
        </span>
      ))}
    </span>
  );
}

// One 13/20 line of a stat card (G2 §4.1): its parts in their tones joined by a dot, or the Mist line for none.

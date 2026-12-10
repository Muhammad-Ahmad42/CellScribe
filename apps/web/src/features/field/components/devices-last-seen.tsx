import type { DevicesWords } from "../lib/devices-words";

type DevicesLastSeenProps = {
  value: string | null;
  words: DevicesWords["lastSeen"];
};

const DASH = "—";

export function DevicesLastSeen({ value, words }: DevicesLastSeenProps) {
  if (value) return <span className="tabular-nums">{value}</span>;
  const reading = `${words.never}. ${words.neverTip}`;
  return (
    <span title={words.neverTip} className="text-text-muted">
      <span aria-hidden="true">{DASH}</span>
      <span className="sr-only">{reading}</span>
    </span>
  );
}
// J16's last seen (J16 §8): the time in the workspace zone, or a dash that says "Not seen yet" and why on hover.

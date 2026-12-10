import { globeGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import type { OutgoingRecipient, SendText } from "@/lib/approvals";
import { displayName, pluralTemplate } from "@/lib/format";

type SendPeopleProps = {
  people: readonly OutgoingRecipient[];
  words: SendText;
};

function nameOf(person: OutgoingRecipient, words: SendText): string {
  if (person.address !== null) return displayName(person.address);
  const label = displayName(person.label);
  if (person.member_count === null) return label;
  return pluralTemplate(words.people, person.member_count, { label });
}

export function SendPeople({ people, words }: SendPeopleProps) {
  return (
    <dd className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-mark-row">
      {people.map((person, index) => (
        <span
          key={`${person.label}:${index}`}
          className="inline-flex min-w-0 flex-wrap items-center gap-inline-mark"
        >
          <bdi className="wrap-anywhere">
            {nameOf(person, words)}
            {index < people.length - 1 ? "," : ""}
          </bdi>
          {person.external ? (
            <Pill tone="warning" size="sm" icon={globeGlyph}>
              {words.outside}
            </Pill>
          ) : null}
        </span>
      ))}
    </dd>
  );
}
// One recipient line of O6 (O6 §6): each name, a list with its people, and the small warning pill after an outside one.

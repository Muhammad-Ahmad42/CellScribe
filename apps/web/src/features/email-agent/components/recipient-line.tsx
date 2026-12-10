import { globeGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { displayName } from "@/lib/format";

import type { Reply } from "../schemas/reply-schema";

type Recipient = Reply["recipients"]["to"][number];

type RecipientLineProps = {
  people: readonly Recipient[];
  outside: string;
  external: boolean;
};

export function RecipientLine({
  people,
  outside,
  external,
}: RecipientLineProps) {
  return (
    <dd className="flex flex-wrap items-center gap-inline-mark">
      {people.map((person) => (
        <span key={person.label} className="contents">
          <span className="wrap-anywhere">{displayName(person.label)}</span>
          {person.external && external ? (
            <Pill tone="warning" size="sm" icon={globeGlyph}>
              {outside}
            </Pill>
          ) : null}
        </span>
      ))}
    </dd>
  );
}
// One recipient line (F5 §4.1): each address wrapping anywhere, an outside one followed by its small warning pill.
